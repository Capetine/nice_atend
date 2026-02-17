export async function onRequestGet({ env }) {
  return new Response(JSON.stringify({
    ok: true,
    geminiModel: env.GEMINI_MODEL || 'gemini-3-flash-preview',
    cloudinary: !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET)
  }), { headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }});
}
