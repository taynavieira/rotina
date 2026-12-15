/**
 * Ponte entre o Google Agenda da Tayná e o app Rotina (taynavieira.github.io/rotina).
 *
 * Como instalar (uma vez só, uns 5 minutos):
 * 1. Entre em https://script.google.com com a conta taynavieira.trackplus@gmail.com
 *    e clique em "Novo projeto". Dê o nome "Rotina - Agenda".
 * 2. Apague o que estiver no editor, cole TODO este arquivo e salve (Ctrl+S).
 * 3. Clique em "Implantar" → "Nova implantação" → engrenagem → "App da Web".
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 *    Clique em "Implantar", autorize o acesso à agenda e copie o "URL do app da Web"
 *    (termina em /exec).
 * 4. No app Rotina: Meu ritmo e compromissos fixos → Google Agenda → cole o endereço → Conectar.
 *
 * Segurança: o app cria uma chave secreta e a envia na primeira conexão. A partir daí,
 * este script só responde para quem tiver essa chave. Para trocar a chave (por exemplo,
 * se conectar de novo do zero), rode a função resetarChave() aqui no editor.
 * O script só LÊ a agenda; não cria, altera nem apaga nada.
 */

const DIAS_ANTES = 1;    // quantos dias para trás buscar
const DIAS_DEPOIS = 21;  // quantos dias para frente buscar

function doGet(e) {
  const k = String((e && e.parameter && e.parameter.k) || '');
  const props = PropertiesService.getScriptProperties();
  const salva = props.getProperty('CHAVE');
  if (!salva) {
    if (k.length < 20) return json_({ ok: false, erro: 'chave' });
    props.setProperty('CHAVE', k); // primeira conexão: guarda a chave enviada pelo app
  } else if (k !== salva) {
    return json_({ ok: false, erro: 'chave' });
  }

  const tz = Session.getScriptTimeZone();
  const ini = new Date(); ini.setHours(0, 0, 0, 0); ini.setDate(ini.getDate() - DIAS_ANTES);
  const fim = new Date(ini); fim.setDate(fim.getDate() + DIAS_ANTES + DIAS_DEPOIS);
  const cals = CalendarApp.getAllCalendars().filter(function (c) { return !c.isHidden() && c.isSelected(); });
  const eventos = [];
  cals.forEach(function (cal) {
    cal.getEvents(ini, fim).forEach(function (ev) {
      try { if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return; } catch (x) {}
      const txt = (ev.getLocation() || '') + ' ' + (ev.getDescription() || '');
      const m = txt.match(/https:\/\/(meet\.google\.com|[\w.-]*zoom\.us|teams\.microsoft\.com|teams\.live\.com)\/[^\s"'<>]+/);
      const o = { id: ev.getId(), t: ev.getTitle() || '(sem título)', cal: cal.getName(), local: ev.getLocation() || '', meet: m ? m[0] : '' };
      if (ev.isAllDayEvent()) {
        o.dia = true;
        o.di = Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd');
        o.df = Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd'); // exclusivo
      } else {
        o.ini = ev.getStartTime().getTime();
        o.fim = ev.getEndTime().getTime();
      }
      eventos.push(o);
    });
  });
  return json_({ ok: true, tz: tz, gerado: Date.now(), eventos: eventos });
}

function resetarChave() {
  PropertiesService.getScriptProperties().deleteProperty('CHAVE');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
