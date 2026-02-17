import catalogo from '../../src/catalogo.json';

function json(obj, status=200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }
  });
}

function calcularTotal(preco4h, horas) {
  if (!horas || horas <= 4) return preco4h;
  const horaExtra = preco4h / 4;
  return Math.round((preco4h + (horaExtra * (horas - 4))) * 100) / 100;
}

export async function onRequestPost({ request }) {
  const { tipo, horas } = await request.json();
  const key = (tipo || '').toLowerCase();
  const item = catalogo.equipamentos[key];
  if (!item) return json({ ok:false, error:'Tipo inválido' }, 400);

  const preco4h = item.preco_4h;
  const h = Number(horas || 4);
  const total = calcularTotal(preco4h, h);
  const horaExtra = Math.round((preco4h / 4) * 100) / 100;
  return json({ ok:true, tipo:key, preco4h, horas:h, horaExtra, total });
}
