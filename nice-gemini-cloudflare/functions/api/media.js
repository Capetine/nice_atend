function json(obj, status=200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }
  });
}

function basicAuthHeader(key, secret) {
  const token = btoa(`${key}:${secret}`);
  return `Basic ${token}`;
}

async function cloudinarySearch(env, folder, resourceType) {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  const key = env.CLOUDINARY_API_KEY;
  const secret = env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return [];

  const url = `https://api.cloudinary.com/v1_1/${cloud}/resources/search`;
  const expression = `folder="${folder}" AND resource_type:${resourceType}`;

  const r = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': basicAuthHeader(key, secret)
    },
    body: JSON.stringify({
      expression,
      sort_by: [{ created_at: 'desc' }],
      max_results: 30
    })
  });

  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || 'Cloudinary search error');

  const resources = data.resources || [];
  return resources.map(x => ({
    type: resourceType === 'video' ? 'video' : 'image',
    title: x.public_id,
    url: x.secure_url
  }));
}

export async function onRequestGet({ request, env }) {
  try {
    const u = new URL(request.url);
    const kind = (u.searchParams.get('kind') || '').toLowerCase();

    if (kind !== 'livro') return json({ ok:true, kind, items: [], source: 'cloudinary' });

    const folder = 'equipamentos/livro';
    const images = await cloudinarySearch(env, folder, 'image');
    const videos = await cloudinarySearch(env, folder, 'video');
    const items = [...images, ...videos];

    return json({ ok:true, kind, items, source: 'cloudinary' });
  } catch (e) {
    return json({ ok:false, error: String(e?.message || e) }, 500);
  }
}
