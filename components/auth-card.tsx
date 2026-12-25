import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function AuthCard({
  title,
  description,
  backHref = '/',
  children
}: {
  title: string;
  description: string;
  backHref?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Link href={backHref} className="inline-block rounded-md p-2 transition-colors hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
          <span className="sr-only">Back</span>
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="my-10 grid gap-4 px-4 pb-4">
            <div className="space-y-1 text-center">
              <h1 className="text-2xl font-bold">{title}</h1>
              <p className="my-2 text-muted-foreground">{description}</p>
            </div>
            {children}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
