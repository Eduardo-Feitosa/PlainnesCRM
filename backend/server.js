require('dotenv').config();
const app = require('./app');
const AgendadorRelatorio = require('./src/services/AgendadorRelatorio');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);

  AgendadorRelatorio.iniciar();
});
