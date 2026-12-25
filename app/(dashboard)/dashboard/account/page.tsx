// @ts-nocheck
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { createClient } from '@/utils/supabase/server';
import {
  getUser,
  getUserDetails
} from '@/utils/supabase/queries';
import { updateName, updateEmail } from '@/utils/auth-helpers/server';
import { ImageUpload } from './image-upload'; 
import { redirect } from 'next/navigation';

export default async function AccountPage() {
  const supabase = createClient() as any as any;
  const [user, userDetails] = await Promise.all([
    getUser(supabase),
    getUserDetails(supabase),
  ]);

  if (!user) {
    return redirect('/signin'); // Keep this for user redirection
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/40 gap-4">
      <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-2">
        <Card className="flex flex-col gap-4">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Update your personal details here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={updateName} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  defaultValue={user.user_metadata.full_name || ''}
                  placeholder="Enter your full name"
                />
              </div>
              <Button type="submit">Update Name</Button>
            </form>
            <form action={updateEmail} className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="newEmail">Email</Label>
                <Input
                  id="newEmail"
                  name="newEmail"
                  type="email"
                  defaultValue={user.email}
                  placeholder="Enter your new email"
                />
              </div>
              <Button type="submit">Update Email</Button>
            </form>
            {/* Pass userDetails to ImageUpload */}
            <ImageUpload user={userDetails} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
