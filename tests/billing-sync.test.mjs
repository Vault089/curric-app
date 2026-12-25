// The code behind the Stripe webhook, with stand-ins for Stripe and the database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { syncSubscription } from '../lib/billing-sync.ts';

const stripe = (customer, status = 'active') => ({
  subscriptions: {
    retrieve: async (id) => ({
      id, customer, status, metadata: {}, cancel_at_period_end: false, created: 1000,
      current_period_start: 1000, current_period_end: 2000, cancel_at: null, canceled_at: null,
      ended_at: null, trial_start: null, trial_end: null,
      items: { data: [{ price: { id: 'price_1' }, quantity: 1 }] }
    })
  }
});

function database({ saveError = null } = {}) {
  const saved = [];
  return {
    saved,
    from: (table) => ({
      select: () => ({
        eq: (_column, value) => ({
          maybeSingle: async () => ({ data: value === 'cus_known' ? { id: 'user-1' } : null, error: null })
        })
      }),
      upsert: async (row) => {
        saved.push([table, row]);
        return { error: saveError };
      }
    })
  };
}

test('saves the subscription for the right person', async () => {
  const db = database();
  assert.equal(await syncSubscription(stripe('cus_known'), db, 'sub_1'), true);
  const [table, row] = db.saved[0];
  assert.equal(table, 'subscriptions');
  assert.equal(row.user_id, 'user-1');
  assert.equal(row.status, 'active');
  assert.equal(row.current_period_end, '1970-01-01T00:33:20.000Z');
  assert.equal(row.ended_at, null);
});

test('ignores customers that are not ours', async () => {
  const db = database();
  assert.equal(await syncSubscription(stripe('cus_other'), db, 'sub_1'), false);
  assert.equal(db.saved.length, 0);
});

test('reports a failed save, so Stripe tries again', async () => {
  await assert.rejects(syncSubscription(stripe('cus_known'), database({ saveError: { message: 'down' } }), 'sub_1'), /down/);
});
