export const resolveMediaUrl = (link?: string | null): string | undefined => {
  if (!link) {
    return undefined;
  }

  const mediaBaseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, "");
  const s3Origin = process.env.NEXT_PUBLIC_MEDIA_S3_ORIGIN?.replace(/\/+$/, "");

  // Keep stored object keys intact; only replace this application's S3 origin.
  if (mediaBaseUrl && s3Origin && /^https?:\/\//i.test(link)) {
    try {
      const url = new URL(link);
      if (url.origin === new URL(s3Origin).origin && !url.search) {
        return `${mediaBaseUrl}${url.pathname}${url.hash}`;
      }
    } catch {
      // Preserve the existing fallback for malformed or external URLs.
    }
  }

  if (/^(https?:|blob:|data:)/i.test(link)) {
    return encodeURI(link);
  }

  const normalizedPath = link.startsWith("/") ? link : `/${link}`;
  if (mediaBaseUrl && /^\/(upload|userUpload|channelUpload|suggestionUpload|videoUpload)\//.test(normalizedPath)) {
    return `${mediaBaseUrl}${encodeURI(normalizedPath)}`;
  }
  return `${process.env.NEXT_PUBLIC_BASE_URL}${encodeURI(normalizedPath)}`;
};
