(() => {
  'use strict';
  const endpoint = 'https://yyltagrgzrjteltnkolw.supabase.co/functions/v1/shop-assistant';
  if (
    location.href !== 'https://dortenestler-cyber.github.io/cashflow-app/liste/' ||
    window.top !== window
  )
    return;
  const el = (id) => document.getElementById(id);
  const note = (text) => {
    el('message').textContent = text;
  };
  const make = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const field = el('access');
  field.disabled = false;
  let session = null;
  const controls = (busy) => {
    for (const node of document.querySelectorAll('#shop button,#shop input,#open'))
      node.disabled = busy;
  };
  function logout(message = 'Abgemeldet.') {
    if (session) {
      session.access = '';
      session.request?.abort();
    }
    session = null;
    field.value = '';
    for (const id of ['items', 'pending', 'count', 'stamp']) el(id).replaceChildren();
    el('shop').hidden = el('logout').hidden = true;
    el('login').hidden = false;
    controls(false);
    note(message);
  }
  function draw(data) {
    const open = data.items.filter((x) => !x.done);
    el('count').textContent = open.length + ' offen';
    el('stamp').textContent = 'Stand: ' + new Date(data.updated_at).toLocaleString('de-DE');
    const queue = el('pending');
    queue.replaceChildren();
    if (data.pending.length)
      queue.append(make('h2', 'Wartet auf die App · ' + data.pending.length));
    for (const cmd of data.pending) {
      const item = data.items.find((x) => x.id === cmd.item_id);
      const change =
        cmd.op === 'set_quantity'
          ? 'Menge ' + cmd.quantity
          : cmd.op === 'remove'
            ? 'Entfernen'
            : cmd.done
              ? 'Abhaken'
              : 'Wieder öffnen';
      queue.append(make('p', (item?.name || 'Artikel') + ' · ' + change));
    }
    const items = el('items');
    items.replaceChildren();
    if (!data.items.length) items.append(make('p', 'Die Liste ist leer.'));
    for (const done of [false, true]) {
      const group = data.items.filter((x) => x.done === done);
      if (!group.length) continue;
      items.append(make('h2', done ? 'Abgehakt' : 'Noch einkaufen'));
      for (const item of group) {
        const row = make('article', '');
        const last = data.pending
          .filter((c) => c.item_id === item.id && c.op === 'set_done')
          .at(-1);
        const target = !(last?.done ?? item.done);
        const toggle = make('button', target ? 'Abhaken' : 'Wieder öffnen');
        toggle.className = 'primary';
        toggle.onclick = () => update({ item_id: item.id, op: 'set_done', done: target });
        const quantity = make('input', '');
        Object.assign(quantity, {
          type: 'number',
          min: '1',
          max: '9999',
          step: '1',
          required: true,
          value: item.quantity,
        });
        quantity.setAttribute('aria-label', 'Menge für ' + item.name);
        const save = make('button', 'Menge setzen');
        save.onclick = () => {
          if (quantity.reportValidity())
            update({ item_id: item.id, op: 'set_quantity', quantity: quantity.valueAsNumber });
        };
        row.append(make('strong', item.quantity + ' × ' + item.name), toggle, quantity, save);
        items.append(row);
      }
    }
    el('login').hidden = true;
    el('shop').hidden = el('logout').hidden = false;
  }
  async function update(command) {
    const s = session;
    if (!s || s.request) return;
    const request = (s.request = new AbortController());
    const timer = setTimeout(() => request.abort(), 15000);
    controls(true);
    note('Liste wird aktualisiert …');
    async function api(body) {
      const headers = { authorization: 'Bearer ' + s.access };
      if (body) headers['content-type'] = 'application/json';
      else if (s.last) headers['x-shop-command'] = s.last.id;
      const r = await fetch(endpoint, {
        method: body ? 'POST' : 'GET',
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        mode: 'cors',
        referrerPolicy: 'no-referrer',
        signal: request.signal,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) throw r.status;
      return r.json();
    }
    try {
      const submitted = command ? await api(command) : null;
      if (session !== s) return;
      if (submitted) s.last = { id: submitted.id, command };
      const data = await api();
      if (session !== s) return;
      draw(data);
      const last = s.last;
      if (!last) {
        note('');
        return;
      }
      const receipt = data.receipt?.id === last.id ? data.receipt.status : null;
      if (receipt === 'applied' || receipt === 'missing') {
        note(
          receipt === 'applied'
            ? 'Letzte Änderung von CashFlow bestätigt.'
            : 'CashFlow konnte den Artikel nicht mehr finden.',
        );
        s.last = null;
        return;
      }
      if (receipt === 'pending' || data.pending.some((x) => x.id === last.id)) {
        note('Letzte Änderung wartet auf die App.');
        return;
      }
      const item = data.items.find((x) => x.id === last.command.item_id);
      const matches =
        item &&
        (last.command.op === 'set_done'
          ? item.done === last.command.done
          : item.quantity === last.command.quantity);
      note(
        matches
          ? 'Gewünschter Zustand sichtbar. Keine Einzelbestätigung.'
          : 'Letzte Änderung nicht mehr offen. Der Stand weicht ab. Bitte prüfen.',
      );
      s.last = null;
    } catch (status) {
      if (session !== s) return;
      if (el('shop').hidden || status === 401 || status === 403)
        logout('Zugang nicht bestätigt. Bitte erneut anmelden.');
      else
        note(
          status === 429
            ? 'Zu viele offene Änderungen. Bitte CashFlow öffnen.'
            : 'Stand unbestätigt. Vor einer weiteren Änderung bitte aktualisieren.',
        );
    } finally {
      clearTimeout(timer);
      if (session === s) {
        s.request = null;
        controls(false);
      }
    }
  }
  logout('');
  el('open').onclick = () => {
    if (!/^[a-f0-9]{64}$/.test(field.value)) {
      field.value = '';
      note('Bitte den vollständigen Listenschlüssel eingeben.');
      return;
    }
    session = { access: field.value };
    field.value = '';
    update();
  };
  field.onkeydown = (e) => {
    if (e.key === 'Enter') el('open').click();
  };
  el('refresh').onclick = () => update();
  el('logout').onclick = () => logout();
  addEventListener('pagehide', () => logout());
  addEventListener('pageshow', (e) => {
    if (e.persisted) logout();
  });
})();
