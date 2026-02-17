import prompt from '../../src/prompt.js';
import catalogo from '../../src/catalogo.json';

function json(obj, status=200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'POST,OPTIONS'
    }
  });
}

function detectCloseIntent(text) {
  const t = (text || '').toLowerCase();
  const triggers = [
    'quero fechar','fechar','reservar','reserva','confirmar','pode ser','vamos fechar','como faço','como faz',
    'vamos reservar','quero reservar','pode reservar','pode confirmar'
  ];
  return triggers.some(k => t.includes(k));
}

function buildWhatsAppLink(payload) {
  const txt =
`Olá Ludimila! 😊
Cliente quer fechar/reservar.

• Nome: ${payload.nome || '-'}
• Telefone: ${payload.telefone || '-'}
• Evento: ${payload.tipoEvento || '-'}
• Data: ${payload.dataEvento || '-'}
• Local: ${payload.localEvento || '-'}
• Equipamento: ${payload.equipamento || '-'}
• Horas: ${payload.horas || '-'}
• Valor estimado: R$ ${payload.valorEstimado ?? '-'}

Pode enviar as instruções de reserva (sinal) e o contrato para assinatura? Obrigado!`;

  return `https://wa.me/${catalogo.handoff.whatsapp_e164}?text=${encodeURIComponent(txt)}`;
}

export async function onRequestOptions() {
  return json({ ok: true });
}

export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const body = await request.json();
    const message = body?.message || '';
    const lead = body?.lead || {};

    // Handoff
    if (detectCloseIntent(message)) {
      const payload = {
        nome: lead?.nome,
        telefone: lead?.telefone,
        tipoEvento: lead?.tipoEvento,
        dataEvento: lead?.dataEvento,
        localEvento: lead?.localEvento,
        equipamento: lead?.equipamento,
        horas: lead?.horas,
        valorEstimado: lead?.valorEstimado
      };
      const missing = [];
      if (!payload.nome) missing.push('nome');
      if (!payload.telefone) missing.push('telefone');
      if (!payload.dataEvento) missing.push('data do evento');
      if (!payload.localEvento) missing.push('local do evento');
      if (!payload.equipamento) missing.push('equipamento escolhido');
      if (!payload.horas) missing.push('quantas horas');

      if (missing.length === 0) {
        const waLink = buildWhatsAppLink(payload);
        return json({
          ok: true,
          reply: `Perfeito, ${payload.nome}! 😍 Vou te encaminhar agora pra Ludimila (financeiro), que cuida da reserva e do contrato. É só clicar aqui pra mandar tudo certinho pra ela:`,
          handoff: { name: catalogo.handoff.responsavel, waLink },
          mediaSuggest: ['livro']
        });
      }
    }

    // Gemini call (REST)
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) return json({ ok:false, error:'Faltou configurar GEMINI_API_KEY nas variáveis do Cloudflare.' }, 500);

    const model = env.GEMINI_MODEL || 'gemini-3-flash-preview';

    const catalogSummary =
`CATÁLOGO (4h):
- Totem de Fotos: R$ 1200
- Cabine de Fotos: R$ 1500
- Espelho Mágico: R$ 1400
- Totem Retrô Lambe-Lambe: R$ 1300
- Plataforma 360: R$ 1100
REGRAS:
- Mínimo 3h, comum 4h
- Chegamos 1h antes para montagem
- Hora extra: valor/4 por hora adicional
- Bônus por tempo limitado em equipamentos de foto: Livro OU Banner
- Inclusos: 2 molduras + 4 cópias (polaroid ou tirinhas) + fotos ilimitadas`;

    const full = `${prompt}

${catalogSummary}

CLIENTE: ${message}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: full }]}],
        generationConfig: { temperature: 0.8, maxOutputTokens: 600 }
      })
    });

    const data = await r.json();
    if (!r.ok) {
      return json({ ok:false, error: data?.error?.message || 'Erro do Gemini' }, 500);
    }

    const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || 'Desculpa 😅 não consegui responder agora.';
    return json({ ok:true, reply });
  } catch (e) {
    return json({ ok:false, error: String(e?.message || e) }, 500);
  }
}
