// Runs once a day and deletes submissions older than 30 days, as the privacy policy says.
import { getStore } from '@netlify/blobs';

export const KEEP_DAYS = 30;

export default async () => {
  const store = getStore('submissions');
  const limit = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();
  const { blobs } = await store.list();
  const old = blobs.filter(({ key }) => (key.split('/')[1] || '').split('_')[0] < limit);
  await Promise.all(old.map(({ key }) => store.delete(key)));
  console.log(`Deleted ${old.length} old submissions.`);
  return new Response(null, { status: 204 });
};

export const config = { schedule: '@daily' };
