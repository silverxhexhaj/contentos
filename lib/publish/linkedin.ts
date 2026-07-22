/**
 * LinkedIn UGC Posts publishing adapter (one production adapter).
 * Requires a platform_account row with access_token_enc + external_id (person URN).
 */

export interface LinkedInPublishInput {
  accessToken: string;
  /** LinkedIn person or organization URN, e.g. urn:li:person:xxx */
  authorUrn: string;
  caption: string;
  imageUrl?: string;
}

export interface LinkedInPublishResult {
  ok: boolean;
  providerRef?: string;
  error?: string;
}

export async function publishLinkedInPost(
  input: LinkedInPublishInput
): Promise<LinkedInPublishResult> {
  const text = input.caption.trim();
  if (!text) {
    return { ok: false, error: 'Caption is empty' };
  }
  if (!input.authorUrn.startsWith('urn:li:')) {
    return {
      ok: false,
      error: 'LinkedIn account missing author URN (external_id)',
    };
  }

  try {
    const body = {
      author: input.authorUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text },
          shareMediaCategory: input.imageUrl ? 'ARTICLE' : 'NONE',
          ...(input.imageUrl
            ? {
                media: [
                  {
                    status: 'READY',
                    originalUrl: input.imageUrl,
                  },
                ],
              }
            : {}),
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        error: `LinkedIn API ${res.status}: ${errText.slice(0, 400)}`,
      };
    }

    const ref = res.headers.get('x-restli-id') || undefined;
    return { ok: true, providerRef: ref };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'LinkedIn publish failed',
    };
  }
}
