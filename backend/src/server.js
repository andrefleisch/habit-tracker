import express from 'express';
import db from './db/conn.js';

console.log('DB pronto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// util: dia local em YYYY-MM-DD
function hojeLocalISO() {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// util: voltar X dias (local) a partir de uma data YYYY-MM-DD
function voltarDias(dataISO, qtd) {
  const d = new Date(dataISO + 'T00:00:00'); // local
  d.setDate(d.getDate() - qtd);
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

app.get('/habitos', (req, res) => {
  const rows = db
    .prepare('SELECT id, nome, data_criacao FROM habitos ORDER BY id DESC;')
    .all();
  res.json(rows);
});

app.post('/habitos', (req, res, next) => {
  const { nome } = req.body;

  if (!nome || typeof nome !== 'string' || nome.trim() === '') {
    return next(new HttpError(400, 'Nome é obrigatório'));
  }

  const nomeVer = nome.trim();

  const result = db
    .prepare('INSERT INTO habitos (nome) VALUES (?);')
    .run(nomeVer);
  const id = Number(result.lastInsertRowid);

  const habitoCriado = db
    .prepare('SELECT id, nome, data_criacao FROM habitos WHERE id = ?;')
    .get(id);

  res.status(201).json(habitoCriado);
});

app.delete('/habitos/:id', (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return next(new HttpError(400, 'ID inválido'));
  }

  const result = db.prepare('DELETE FROM habitos WHERE id = ?;').run(id);

  if (result.changes === 0) {
    return next(new HttpError(404, 'Hábito não encontrado'));
  }

  res.status(204).send();
});

app.post('/habitos/:id/check', (req, res, next) => {
  const idHabito = Number(req.params.id);

  if (!Number.isInteger(idHabito) || idHabito <= 0) {
    return next(new HttpError(400, 'ID inválido'));
  }

  let dia = hojeLocalISO();

  if (req.body && req.body.dia != null) {
    dia = req.body.dia;
  }

  if (typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
    return next(new HttpError(400, 'Dia inválido: formato YYYY-MM-DD'));
  }

  const habito = db
    .prepare('SELECT id FROM habitos WHERE id = ?;')
    .get(idHabito);
  if (!habito) {
    return next(new HttpError(404, 'Hábito não encontrado'));
  }

  try {
    db.prepare('INSERT INTO habito_checks (id_habito, dia) VALUES (?, ?);').run(
      idHabito,
      dia,
    );
    return res.status(201).json({ ok: true, id_habito: idHabito, dia });
  } catch (e) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(204).send(); // idempotente
    }
    next(e);
  }
});

app.delete('/habitos/:id/check', (req, res, next) => {
  const idHabito = Number(req.params.id);

  if (!Number.isInteger(idHabito) || idHabito <= 0) {
    return next(new HttpError(400, 'ID inválido'));
  }

  const dia = req.query.dia;

  if (!dia || typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
    return next(new HttpError(400, 'Dia inválido: formato YYYY-MM-DD'));
  }

  db.prepare('DELETE FROM habito_checks WHERE id_habito = ? AND dia = ?;').run(
    idHabito,
    dia,
  );

  res.status(204).send(); // idempotente
});

app.get('/habitos/:id/stats', (req, res, next) => {
  const idHabito = Number(req.params.id);

  if (!Number.isInteger(idHabito) || idHabito <= 0) {
    return next(new HttpError(400, 'ID inválido'));
  }

  //parte da consistencia
  const diasConsistencia = req.query.dias ? Number(req.query.dias) : 30;

  if (
    !Number.isInteger(diasConsistencia) ||
    diasConsistencia <= 0 ||
    diasConsistencia > 365
  ) {
    return next(new HttpError(400, 'Dias inválidos (1 a 365)'));
  }

  const habito = db
    .prepare('SELECT id FROM habitos WHERE id = ?;')
    .get(idHabito);
  if (!habito) {
    return next(new HttpError(404, 'Hábito não encontrado'));
  }

  const rows = db
    .prepare(
      'SELECT dia FROM habito_checks WHERE id_habito = ? ORDER BY dia ASC;',
    )
    .all(idHabito);

  const diasChecked = [];
  for (const r of rows) {
    diasChecked.push(r.dia);
  }

  const set = new Set(diasChecked);
  const hoje = hojeLocalISO();

  let checksPeriodo = 0;
  for (let i = 0; i < diasConsistencia; i++) {
    const dia = voltarDias(hoje, i);
    if (set.has(dia)) checksPeriodo++;
  }

  const consistencia = checksPeriodo / diasConsistencia;
  // parte do streak

  let streakAtual = 0;

  for (let i = 0; ; i++) {
    const dia = voltarDias(hoje, i);

    if (set.has(dia)) {
      streakAtual++;
    } else {
      break;
    }
  }

  let melhorStreak = 0;
  let atual = 0;

  for (let i = 0; i < diasChecked.length; i++) {
    if (i === 0) {
      atual = 1;
    } else {
      const prev = diasChecked[i - 1];
      const cur = diasChecked[i];

      const esperado = voltarDias(cur, 1);

      if (prev === esperado) {
        atual++;
      } else {
        atual = 1;
      }
    }
    if (atual > melhorStreak) {
      melhorStreak = atual;
    }
  }
  return res.json({
    diasConsistencia,
    checksPeriodo,
    consistencia,
    streakAtual,
    melhorStreak,
  });
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err instanceof HttpError) {
    return res.status(err.status).json({ erro: err.message });
  }

  res.status(500).json({ erro: 'Erro inesperado' });
});

app.listen(PORT, () => {
  console.log('Subiu');
});
