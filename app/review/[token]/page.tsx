import type { Metadata } from 'next';
import { createServiceClient } from '@/lib/db/supabase';
import {
  getBusinessByShareToken,
  getReviewPosts,
  businessRowToApp,
  postRowToApp,
} from '@/lib/db/queries';
import { ReviewClient } from './ReviewClient';

export const metadata: Metadata = {
  title: 'Content review — ContentOS',
  description: 'Review and approve upcoming social content',
};

// Always render fresh — the review list changes as posts are sent/approved.
export const dynamic = 'force-dynamic';

export default async function ReviewPage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;

  let business = null;
  let posts: ReturnType<typeof postRowToApp>[] = [];

  if (token && token.length >= 16) {
    try {
      const svc = createServiceClient();
      const dbBiz = await getBusinessByShareToken(svc, token);
      if (dbBiz) {
        business = businessRowToApp(dbBiz);
        posts = (await getReviewPosts(svc, dbBiz.userId, dbBiz.slug)).map(postRowToApp);
      }
    } catch {
      business = null;
    }
  }

  if (!business) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f4f6f6',
          fontFamily: 'var(--font-geist-sans), sans-serif',
          padding: 24,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 360 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔗</div>
          <h1 style={{ fontSize: 18, fontWeight: 600, color: '#0b0f10', marginBottom: 8 }}>
            This review link isn&apos;t active
          </h1>
          <p style={{ fontSize: 13, color: '#647070', lineHeight: 1.6 }}>
            The link may have been disabled or replaced. Ask your content team to send you a
            fresh one.
          </p>
        </div>
      </main>
    );
  }

  return <ReviewClient token={token} business={business} initialPosts={posts} />;
}
