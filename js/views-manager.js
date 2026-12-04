/* Telas do gestor (computador e celular): 6 Solicitações pendentes · 7 Registrar devolução · 8 Registrar destinação
   + Itens (painel geral) e Configurações (prazo, horário, critérios). */
(function (LP) {
  const I = LP.icon, E = LP.esc;
  LP.gui = LP.gui || { filtroStatus: '', filtroCat: '', filtroPeriodo: '', busca: '', criterioNovo: '', destTipo: null, destSelId: null };

  /* No computador: menu lateral. No celular (até 860 px): cabeçalho no topo, abas embaixo
     e tabelas viram cartões (ver .table-cards no CSS). */
  function layout(active, title, sub, content, actions, back, mobileTitle) {
    const st = LP.store.state, s = st.sessao;
    const pend = st.itens.filter(function (i) { return i.solicitacao && i.solicitacao.estado === 'pendente'; }).length;
    const aband = st.itens.filter(function (i) { return i.status === 'abandonado'; }).length;
    const nav = [
      ['solicitacoes', 'Solicitações', 'inbox', pend],
      ['itens', 'Itens', 'list', 0],
      ['destinacao', 'Destinação', 'box', aband],
      ['config', 'Configurações', 'gear', 0, 'Config.']
    ];
    const iniciais = s.nome.split(' ').map(function (p) { return p[0]; }).slice(0, 2).join('');
    const mhead = '<header class="m-header g-mhead">' +
      (back ? '<a class="icon-btn" href="' + back + '" aria-label="Voltar">' + I('back', 22) + '</a>'
        : '<a href="#/secretaria/solicitacoes" class="m-logo-link" aria-label="Início"><img class="m-logo" src="assets/mascote.webp" alt="" width="34" height="34"></a>') +
      '<div class="m-title"><h1>' + (mobileTitle || title) + '</h1><p>' + (sub || 'Secretaria · ' + E(s.nome)) + '</p></div>' +
      '<a class="icon-btn" href="#/catalogo" aria-label="Catálogo público" title="Catálogo público">' + I('search', 20) + '</a>' +
      '<button type="button" class="icon-btn" data-action="sair-gestor" aria-label="Sair" title="Sair">' + I('logout', 20) + '</button>' +
      '</header>';
    const tabs = '<nav class="tabbar g-tabbar" aria-label="Menu do gestor">' + nav.map(function (n) {
      const on = n[0] === active;
      return '<a href="#/secretaria/' + n[0] + '" class="tab' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' +
        '<span class="tab-ic">' + I(n[2], 22) + (n[3] ? '<b class="badge" aria-label="' + n[3] + ' pendentes">' + n[3] + '</b>' : '') + '</span>' +
        '<span>' + (n[4] || n[1]) + '</span></a>';
    }).join('') + '</nav>';
    return '<div class="g-shell">' + mhead +
      '<aside class="g-side">' +
      '<div class="g-brand"><img src="assets/mascote.webp" alt="" width="40" height="40"><div><strong>Largados</strong><span>&amp; Perdidos</span></div></div>' +
      '<nav aria-label="Menu do gestor">' + nav.map(function (n) {
        const on = n[0] === active;
        return '<a href="#/secretaria/' + n[0] + '" class="g-nav' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + I(n[2], 20) + '<span>' + n[1] + '</span>' +
          (n[3] ? '<b class="badge">' + n[3] + '</b>' : '') + '</a>';
      }).join('') + '</nav>' +
      '<a href="#/catalogo" class="g-nav g-nav-out">' + I('search', 20) + '<span>Catálogo público</span></a>' +
      '<div class="g-user"><div class="avatar">' + E(iniciais) + '</div>' +
      '<div><strong>' + E(s.nome) + '</strong><span>' + E(s.setor || 'Gestor') + '</span></div>' +
      '<button type="button" class="icon-btn" data-action="sair-gestor" aria-label="Sair">' + I('logout', 18) + '</button></div>' +
      '</aside>' +
      '<section class="g-main">' +
      '<header class="g-top' + (actions ? '' : ' g-top-empty') + '"><div class="g-top-title"><h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="g-top-actions">' + (actions || '') + '</div></header>' +
      '<div class="g-content">' + content + '</div>' +
      '</section>' + tabs + '</div>';
  }

  function guard() {
    const s = LP.store.state.sessao;
    if (s && s.perfil === 'gestor') return null;
    if (!s) { LP.afterLogin = location.hash; return '<div class="g-denied"><p>Redirecionando…</p></div>'; }
    return '<div class="g-denied"><img src="assets/mascote.webp" alt="" width="120" height="120">' +
      '<h1>Área restrita à secretaria</h1><p>Sua conta não tem acesso ao painel da secretaria. Ele é liberado só para o perfil gestor.</p>' +
      '<a class="btn btn-primary" href="#/catalogo">Voltar ao catálogo</a></div>';
  }

  function itemCell(it) {
    return '<div class="cell-item">' + LP.thumb(it, 'sm') + '<div><strong>' + E(it.nome) + '</strong><span>' + it.id + ' · ' + E(LP.categoria(it.categoria).nome) + '</span></div></div>';
  }

  /* ---------- 6 · Solicitações pendentes (RF12, RF13) ---------- */
  LP.views.g_solicitacoes = function () {
    const g = guard(); if (g) return g;
    const st = LP.store.state;
    const comPedido = st.itens.filter(function (i) { return i.status === 'solicitado' && i.solicitacao; })
      .sort(function (a, b) {
        if (a.solicitacao.estado !== b.solicitacao.estado) return a.solicitacao.estado === 'pendente' ? -1 : 1;
        return new Date(a.solicitacao.em) - new Date(b.solicitacao.em);
      });
    const pend = comPedido.filter(function (i) { return i.solicitacao.estado === 'pendente'; }).length;
    const disp = st.itens.filter(function (i) { return i.status === 'disponivel'; }).length;
    const vencendo = st.itens.filter(function (i) { return i.status === 'disponivel' && LP.diasRestantes(i) <= 7; }).length;
    const aband = st.itens.filter(function (i) { return i.status === 'abandonado'; }).length;

    const kpis = '<div class="kpis">' +
      kpi('inbox', pend, 'Solicitações pendentes', 'accent') +
      kpi('search', disp, 'Itens disponíveis', '') +
      kpi('clock', vencendo, 'Vencem em até 7 dias', vencendo ? 'warn' : '') +
      kpi('box', aband, 'Abandonados sem destino', aband ? 'warn' : '') +
      '</div>';

    const tabela = comPedido.length ? '<div class="card"><table class="table table-cards">' +
      '<thead><tr><th>Item</th><th>Solicitante</th><th>Pedido em</th><th>Situação</th><th class="ta-r">Ações</th></tr></thead><tbody>' +
      comPedido.map(function (it) {
        const sol = it.solicitacao, pendente = sol.estado === 'pendente', ehReap = sol.tipo === 'reaproveitamento';
        return '<tr' + (pendente ? ' class="row-hl"' : '') + '><td class="td-full">' + itemCell(it) + '</td>' +
          '<td data-label="Solicitante"><strong>' + E(sol.nome) + '</strong><span class="sub">Matrícula ' + E(sol.matricula) + '</span></td>' +
          '<td data-label="Pedido em">' + LP.fmt.data(sol.em) + '<span class="sub">' + LP.fmt.hora(sol.em) + '</span></td>' +
          '<td class="td-full" data-label="Situação">' +
          (ehReap ? '<span class="chip st-old">Reaproveitamento</span> ' : '') +
          (pendente ? '<span class="chip st-wait">Pendente</span><span class="sub">aguardando análise</span>' : '<span class="chip st-ok">Aprovada</span><span class="sub">aguardando retirada</span>') + '</td>' +
          '<td class="ta-r td-full"><div class="row-actions">' +
          (pendente
            ? '<button type="button" class="btn btn-ghost btn-sm" data-action="recusar" data-id="' + it.id + '">' + I('x', 16) + 'Recusar</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-action="aprovar" data-id="' + it.id + '">' + I('check', 16) + 'Aprovar</button>'
            : '<a class="btn btn-primary btn-sm" href="#/secretaria/devolucao/' + it.id + '">' + I('hand', 16) + (ehReap ? 'Registrar entrega' : 'Registrar devolução') + '</a>') +
          '</div></td></tr>';
      }).join('') + '</tbody></table></div>'
      : '<div class="card empty"><img src="assets/mascote.webp" alt="" width="96" height="96"><h3>Nenhuma solicitação</h3><p>Quando alguém pedir um item pelo site, o pedido aparece aqui.</p></div>';

    const tip = '<div class="tip">' + I('info', 18) + '<p>Aprovar só confirma que o item está guardado e pode ser buscado. A conferência do dono acontece na entrega, em <b>Registrar devolução</b>.</p></div>';

    return layout('solicitacoes', 'Solicitações de retirada', 'Pedidos de retirada e reaproveitamento feitos pela comunidade', kpis + tabela + tip,
      '<a class="btn btn-ghost g-desk-only" href="#/secretaria/itens">' + I('list', 18) + 'Ver todos os itens</a>', '', 'Solicitações');
  };

  function kpi(icon, n, label, tone) {
    return '<div class="kpi ' + tone + '"><span class="kpi-ic">' + I(icon, 20) + '</span><strong>' + n + '</strong><span>' + label + '</span></div>';
  }

  LP.actions.aprovar = function (el) {
    LP.store.aprovar(el.dataset.id);
    LP.toast('Solicitação aprovada. O solicitante já pode buscar o item.');
    LP.render();
  };
  LP.actions.recusar = function (el) {
    const it = LP.store.item(el.dataset.id);
    if (!it || !it.solicitacao) return;
    const ehReap = it.solicitacao.tipo === 'reaproveitamento';
    LP.confirm({
      title: 'Recusar solicitação',
      body: '<p>O item <b>' + E(it.nome) + '</b> ' +
        (ehReap ? 'volta para o catálogo de abandonados.' : 'volta a ficar disponível no catálogo.') +
        ' Informe o motivo para ' + E(it.solicitacao.nome.split(' ')[0]) + '.</p>' +
        '<label class="field"><span>Motivo da recusa <em>*</em></span><select name="motivo">' +
        '<option>A descrição do solicitante não confere com o item</option>' +
        '<option>Outra pessoa comprovou ser a dona do item</option>' +
        '<option>Solicitação duplicada</option>' +
        '<option>Outro motivo</option></select></label>' +
        '<label class="field"><span>Detalhes (obrigatório em "Outro motivo")</span>' +
        '<input name="motivoOutro" maxlength="140" placeholder="Opcional; obrigatório se escolher Outro motivo"></label>',
      ok: 'Recusar', danger: true,
      onOk: function (box) {
        const motivo = box.querySelector('[name=motivo]').value;
        const outro = box.querySelector('[name=motivoOutro]').value.trim();
        if (motivo === 'Outro motivo' && !outro) {
          LP.toast('Descreva o motivo ao selecionar "Outro motivo".', 'error');
          return;
        }
        const motivoFinal = motivo === 'Outro motivo' ? outro : (outro ? motivo + ' — ' + outro : motivo);
        LP.store.recusar(it.id, motivoFinal);
        LP.toast(ehReap ? 'Solicitação recusada. O item voltou para abandonados.' : 'Solicitação recusada. O item voltou ao catálogo.', 'info');
        LP.render();
      }
    });
  };
  LP.actions['sair-gestor'] = function () { LP.store.sair(); LP.toast('Você saiu.', 'info'); LP.go('#/login'); };

  /* ---------- 7 · Registrar devolução (RF14, RF15) ---------- */
  LP.views.g_devolucao = function (p) {
    const g = guard(); if (g) return g;
    const st = LP.store.state;
    const it = p.id && LP.store.item(p.id);
    if (!it) {
      const lista = st.itens.filter(function (i) { return i.status === 'solicitado' || i.status === 'disponivel'; });
      return layout('solicitacoes', 'Registrar devolução', 'Escolha o item que está sendo entregue',
        '<div class="card"><table class="table table-cards"><thead><tr><th>Item</th><th>Status</th><th></th></tr></thead><tbody>' +
        lista.map(function (i) { return '<tr><td class="td-full">' + itemCell(i) + '</td><td data-label="Status">' + LP.statusChip(i.status) + '</td><td class="ta-r td-end"><a class="btn btn-ghost btn-sm" href="#/secretaria/devolucao/' + i.id + '">Selecionar</a></td></tr>'; }).join('') +
        '</tbody></table></div>', '', '#/secretaria/solicitacoes');
    }
    if (it.status === 'devolvido' || (it.status === 'destinado' && it.devolucao)) {
      const d = it.devolucao, ehReapDone = d.tipo === 'reaproveitamento';
      return layout('solicitacoes', ehReapDone ? 'Entrega registrada' : 'Devolução registrada', it.id,
        '<div class="g-two"><div>' + resumo(it) + '</div><div class="card card-pad done-card">' +
        '<div class="success-badge">' + I('check', 36) + '</div><h2>' + E(it.nome) + (ehReapDone ? ' foi entregue para reaproveitamento' : ' foi devolvido') + '</h2>' +
        '<dl class="facts"><div><dt>Retirado por</dt><dd>' + E(d.nome) + ' · ' + E(d.matricula) + '</dd></div>' +
        '<div><dt>Conferência</dt><dd>' + E(d.criterio) + '</dd></div>' +
        '<div><dt>Data e hora</dt><dd>' + LP.fmt.dataHora(d.em) + '</dd></div>' +
        '<div><dt>Gestor responsável</dt><dd>' + E(d.gestor) + '</dd></div></dl>' +
        '<a class="btn btn-primary" href="#/secretaria/solicitacoes">Voltar às solicitações</a></div></div>', '', '#/secretaria/solicitacoes');
    }
    const sol = it.solicitacao;
    const ehReap = !!(sol && sol.tipo === 'reaproveitamento');
    const form = '<form class="card card-pad form" data-form="devolucao" data-id="' + it.id + '" novalidate>' +
      '<h2 class="card-title">Quem está retirando</h2>' +
      (sol ? '<p class="hint">Dados preenchidos a partir da solicitação de ' + E(sol.nome.split(' ')[0]) + '. Ajuste se outra pessoa veio buscar.</p>' : '<p class="hint">Item sem solicitação no site: preencha com os dados de quem está na secretaria.</p>') +
      '<div class="grid-2">' +
      '<label class="field"><span>Nome completo <em>*</em></span><input name="nome" value="' + E(sol ? sol.nome : '') + '" required></label>' +
      '<label class="field"><span>Matrícula ou documento <em>*</em></span><input name="matricula" value="' + E(sol ? sol.matricula : '') + '" required></label>' +
      '</div>' +
      '<fieldset class="field"><legend>Como confirmou a entrega? <em>*</em></legend>' +
      '<div class="crit-list">' + st.config.criterios.map(function (c, idx) {
        return '<label class="crit"><input type="radio" name="criterio" value="' + E(c) + '"' + (idx === 0 ? ' checked' : '') + '><span>' + I('check', 16) + E(c) + '</span></label>';
      }).join('') + '</div>' +
      '<a class="link-btn" href="#/secretaria/config">' + I('gear', 14) + 'Editar lista de critérios</a></fieldset>' +
      '<label class="field"><span>Observação</span><textarea name="obs" rows="2" placeholder="Opcional. Ex.: descreveu o adesivo na tampa."></textarea></label>' +
      '<div class="audit">' + I('history', 18) + '<p>Será registrado com <b>data e hora atuais</b> e <b>' + E(st.sessao.nome) + '</b> como gestor responsável.</p></div>' +
      '<p class="form-error" data-error hidden></p>' +
      '<div class="form-actions"><a class="btn btn-ghost" href="#/secretaria/solicitacoes">Cancelar</a><button class="btn btn-primary" type="submit">' + I('check', 18) + (ehReap ? 'Confirmar entrega' : 'Confirmar devolução') + '</button></div>' +
      '</form>';
    return layout('solicitacoes', ehReap ? 'Registrar entrega' : 'Registrar devolução',
      (ehReap ? 'Reaproveitamento do item ' : 'Entrega do item ') + it.id + ' na secretaria',
      '<div class="g-two"><div>' + resumo(it) + '</div>' + form + '</div>', '', '#/secretaria/solicitacoes');
  };

  function resumo(it) {
    const c = LP.categoria(it.categoria);
    return '<div class="card summary">' + LP.thumb(it, 'lg') +
      '<div class="card-pad"><div class="detail-head"><h2>' + E(it.nome) + '</h2>' + LP.statusChip(it.status) + '</div>' +
      '<p class="detail-desc">' + E(it.descricao) + '</p>' +
      '<dl class="facts facts-compact">' +
      '<div><dt>Código</dt><dd>' + it.id + '</dd></div>' +
      '<div><dt>Categoria</dt><dd>' + E(c.nome) + '</dd></div>' +
      '<div><dt>Achado em</dt><dd>' + E(it.local) + ', ' + LP.fmt.data(it.achadoEm) + '</dd></div>' +
      '<div><dt>Cadastrado por</dt><dd>' + E(it.cadastradoPor.nome) + ' · ' + E(it.cadastradoPor.matricula) + '</dd></div>' +
      '<div><dt>Data limite</dt><dd>' + LP.fmt.data(LP.dataLimite(it)) + '</dd></div>' +
      '</dl>' +
      '<h3 class="section-title">Histórico</h3><ol class="timeline">' +
      it.log.slice().reverse().map(function (l) {
        return '<li><strong>' + E(l.acao) + '</strong><span>' + LP.fmt.dataHora(l.em) + ' · ' + E(l.quem) + '</span></li>';
      }).join('') + '</ol></div></div>';
  }

  LP.forms.devolucao = function (form) {
    const f = form.elements, err = form.querySelector('[data-error]');
    const crit = form.querySelector('[name=criterio]:checked');
    const nome = f.nome.value.trim(), mat = f.matricula.value.trim(), obs = f.obs.value.trim();
    if (!nome || !mat || !crit) {
      err.textContent = 'Preencha nome, matrícula e o critério de conferência.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    const it = LP.store.item(form.dataset.id);
    if (!it) return;
    const ehReap = !!(it.solicitacao && it.solicitacao.tipo === 'reaproveitamento');
    LP.confirm({
      title: ehReap ? 'Confirmar entrega de reaproveitamento?' : 'Confirmar devolução?',
      body: '<p>O item <b>' + E(it.nome) + '</b> será encerrado para <b>' + E(nome) + '</b> (' + E(mat) + '), conferido por <b>' + E(crit.value) + '</b>. Esta ação não pode ser desfeita.</p>',
      ok: ehReap ? 'Confirmar entrega' : 'Confirmar devolução',
      onOk: function () {
        LP.store.devolver(it.id, { nome: nome, matricula: mat, criterio: crit.value, obs: obs });
        LP.toast(ehReap ? 'Reaproveitamento registrado. O item saiu do catálogo.' : 'Devolução registrada. O item saiu do catálogo.');
        LP.render();
      }
    });
  };

  /* ---------- 8 · Registrar destinação (RF20) ---------- */
  LP.views.g_destinacao = function (p) {
    const g = guard(); if (g) return g;
    const st = LP.store.state;
    const aband = st.itens.filter(function (i) { return i.status === 'abandonado'; })
      .sort(function (a, b) { return new Date(a.entrada) - new Date(b.entrada); });
    const reapEmAberto = st.itens.filter(function (i) {
      return i.status === 'solicitado' && i.solicitacao && i.solicitacao.statusOrigem === 'abandonado';
    }).length;
    const destinados = st.itens.filter(function (i) { return i.status === 'destinado'; })
      .sort(function (a, b) { return new Date(b.destinacao.em) - new Date(a.destinacao.em); });
    const sel = (p.id && LP.store.item(p.id)) || aband[0];
    if (sel && sel.id !== LP.gui.destSelId) {
      LP.gui.destSelId = sel.id;
      LP.gui.destTipo = null;
    }

    const lista = '<div class="card pick-list"><div class="card-head"><h2 class="card-title">Abandonados</h2><span class="chip st-old">' + aband.length + '</span></div>' +
      (aband.length ? '<div class="pick-row">' + aband.map(function (i) {
        return '<a class="pick' + (sel && sel.id === i.id ? ' on' : '') + '" href="#/secretaria/destinacao/' + i.id + '">' + LP.thumb(i, 'sm') +
          '<div><strong>' + E(i.nome) + '</strong><span>' + i.id + ' · venceu ' + LP.fmt.data(LP.dataLimite(i)) + '</span></div></a>';
      }).join('') + '</div>' : '<p class="muted card-pad">Nenhum item aguardando destino.</p>') +
      '</div>';

    let form = '';
    if (sel && sel.status === 'abandonado') {
      const hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const tipo = LP.gui.destTipo || 'doacao';
      form = '<form class="card card-pad form" data-form="destinacao" data-id="' + sel.id + '" novalidate>' +
        '<div class="sel-head">' + LP.thumb(sel, 'md', { zoomable: true }) + '<div><span class="eyebrow">' + sel.id + '</span><h2>' + E(sel.nome) + '</h2>' +
        '<p class="muted">' + E(sel.descricao) + '</p></div></div>' +
        '<fieldset class="field"><legend>Destino <em>*</em></legend><div class="dest-grid">' +
        Object.keys(LP.DESTINOS).map(function (k) {
          const d = LP.DESTINOS[k];
          return '<label class="dest dest-' + k + '"><input type="radio" name="tipo" value="' + k + '" data-input="dest-tipo"' + (tipo === k ? ' checked' : '') + '>' +
            '<span>' + I(d.icon, 26) + '<strong>' + d.nome + '</strong><small>' + d.desc + '</small></span></label>';
        }).join('') + '</div></fieldset>' +
        '<div class="grid-2">' +
        (tipo !== 'descarte' ? '<label class="field"><span>' + (tipo === 'doacao' ? 'Instituição' : 'Quem recebe') + ' <em>*</em></span><input name="destinatario"' +
          ' placeholder="' + (tipo === 'doacao' ? 'Nome da instituição' : 'Nome e matrícula') + '" required></label>' : '') +
        '<label class="field"><span>Data <em>*</em></span><input type="date" name="data" value="' + hoje + '" max="' + hoje + '" required></label>' +
        '</div>' +
        '<label class="field"><span>Justificativa <em>*</em></span><textarea name="justificativa" rows="3" placeholder="' +
        (tipo === 'descarte' ? 'Ex.: item quebrado, sem condição de uso.' : 'Ex.: em bom estado, prazo vencido sem procura.') + '" required></textarea></label>' +
        '<div class="audit">' + I('history', 18) + '<p>Registrado por <b>' + E(st.sessao.nome) + '</b>. O item sai do catálogo de abandonados.</p></div>' +
        '<p class="form-error" data-error hidden></p>' +
        '<div class="form-actions"><button class="btn btn-primary" type="submit">' + I('check', 18) + 'Registrar destinação</button></div>' +
        '</form>';
    } else {
      form = '<div class="card empty"><img src="assets/mascote.webp" alt="" width="96" height="96"><h3>Tudo em dia</h3><p>Não há itens abandonados esperando destino.</p></div>';
    }

    const avisoReap = reapEmAberto
      ? '<div class="tip">' + I('recycle', 18) + '<p><b>' + reapEmAberto + (reapEmAberto === 1 ? ' item abandonado tem solicitação' : ' itens abandonados têm solicitações') +
        ' de reaproveitamento em aberto.</b> Acompanhe em <a class="link-btn" href="#/secretaria/solicitacoes">Solicitações</a>.</p></div>'
      : '';

    const hist = destinados.length ? '<div class="card"><div class="card-head"><h2 class="card-title">Destinações registradas</h2></div><table class="table table-cards">' +
      '<thead><tr><th>Item</th><th>Destino</th><th>Para</th><th>Data</th><th>Justificativa</th></tr></thead><tbody>' +
      destinados.map(function (i) {
        const d = i.destinacao;
        return '<tr><td class="td-full">' + itemCell(i) + '</td><td data-label="Destino"><span class="chip st-gone">' + LP.DESTINOS[d.tipo].nome + '</span></td><td data-label="Para">' + E(d.destinatario || '—') + '</td><td data-label="Data">' + LP.fmt.data(d.em) + '</td><td class="muted td-full td-wrap" data-label="Justificativa">' + E(d.justificativa) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '';

    return layout('destinacao', 'Registrar destinação', 'Itens com prazo de ' + st.config.prazoDias + ' dias vencido',
      avisoReap + '<div class="g-split">' + lista + form + '</div>' + hist);
  };

  LP.inputs['dest-tipo'] = function (el) { LP.gui.destTipo = el.value; LP.render(); };

  LP.forms.destinacao = function (form) {
    const f = form.elements, err = form.querySelector('[data-error]');
    const tipo = (form.querySelector('[name=tipo]:checked') || {}).value;
    const dest = f.destinatario ? f.destinatario.value.trim() : '';
    const just = f.justificativa.value.trim();
    const dataVal = f.data.value;
    if (!tipo || !just || !dataVal || (tipo !== 'descarte' && !dest)) {
      err.textContent = 'Preencha o destino, ' + (tipo !== 'descarte' ? 'quem recebe, ' : '') + 'a data e a justificativa.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    const it = LP.store.item(form.dataset.id);
    if (!it) return;
    const destinoNome = LP.DESTINOS[tipo].nome;
    LP.confirm({
      title: tipo === 'descarte' ? 'Confirmar descarte do item?' : 'Confirmar destinação?',
      body: '<p>O item <b>' + E(it.nome) + '</b> (' + E(it.id) + ') será encerrado como <b>' + E(destinoNome) + '</b>' +
        (dest ? ' para <b>' + E(dest) + '</b>' : '') + ' em ' + LP.fmt.data(dataVal + 'T12:00:00') + '.</p>' +
        '<p class="muted">Justificativa: ' + E(just) + '. Esta ação não pode ser desfeita.</p>',
      ok: tipo === 'descarte' ? 'Confirmar descarte' : 'Confirmar destinação',
      danger: tipo === 'descarte',
      onOk: function () {
        LP.store.destinar(it.id, { tipo: tipo, destinatario: dest, justificativa: just, data: new Date(dataVal + 'T12:00:00').toISOString() });
        LP.gui.destTipo = null;
        LP.gui.destSelId = null;
        LP.toast('Destinação registrada: ' + destinoNome.toLowerCase() + '.');
        LP.go('#/secretaria/destinacao');
      }
    });
  };

  /* ---------- Itens (painel geral, RF05/RF21) ---------- */
  LP.views.g_itens = function () {
    const g = guard(); if (g) return g;
    const st = LP.store.state, gui = LP.gui, q = gui.busca.toLowerCase();
    const limitePeriodo = gui.filtroPeriodo ? Date.now() - Number(gui.filtroPeriodo) * LP.DAY : 0;
    const contagem = {};
    st.itens.forEach(function (i) { contagem[i.status] = (contagem[i.status] || 0) + 1; });
    const itens = st.itens
      .filter(function (i) { return !gui.filtroStatus || i.status === gui.filtroStatus; })
      .filter(function (i) { return !gui.filtroCat || i.categoria === gui.filtroCat; })
      .filter(function (i) { return !limitePeriodo || new Date(i.entrada).getTime() >= limitePeriodo; })
      .filter(function (i) { return !q || (i.nome + ' ' + i.id + ' ' + i.local + ' ' + LP.categoria(i.categoria).nome).toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return new Date(b.entrada) - new Date(a.entrada); });
    const temFiltro = !!(gui.filtroStatus || gui.filtroCat || gui.filtroPeriodo || gui.busca);
    const filtros = '<div class="seg">' + [['', 'Todos', st.itens.length]].concat(Object.keys(LP.STATUS).map(function (k) { return [k, LP.STATUS[k].nome, contagem[k] || 0]; })).map(function (f) {
      return '<button type="button" class="seg-btn' + (gui.filtroStatus === f[0] ? ' on' : '') + '" data-action="g-filtro" data-status="' + f[0] + '">' + f[1] + ' <b>' + f[2] + '</b></button>';
    }).join('') + '</div>';
    const filtrosSec = '<div class="g-filters-bar">' +
      '<select class="g-filter-select" data-input="g-cat" aria-label="Filtrar por categoria"><option value="">Categoria: todas</option>' +
      LP.categorias().map(function (c) {
        return '<option value="' + E(c.id) + '"' + (gui.filtroCat === c.id ? ' selected' : '') + '>' + E(c.nome) + '</option>';
      }).join('') + '</select>' +
      '<select class="g-filter-select" data-input="g-periodo" aria-label="Filtrar por período">' +
      [['', 'Período: todos'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias'], ['180', 'Últimos 180 dias']].map(function (p) {
        return '<option value="' + p[0] + '"' + (gui.filtroPeriodo === p[0] ? ' selected' : '') + '>' + p[1] + '</option>';
      }).join('') + '</select>' +
      '<label class="search search-sm">' + I('search', 18) + '<input type="search" placeholder="Buscar item ou código" value="' + E(gui.busca) + '" data-input="g-busca"></label>' +
      (temFiltro ? '<button type="button" class="link-btn" data-action="g-limpar-filtros">Limpar filtros</button>' : '') +
      '</div>';
    const table = '<div class="card"><div class="card-head">' + filtros + filtrosSec + '</div>' +
      '<table class="table table-cards"><thead><tr><th>Item</th><th>Status</th><th>Local</th><th>Entrada</th><th>Data limite</th><th></th></tr></thead><tbody>' +
      itens.map(function (i) {
        const dias = LP.diasRestantes(i);
        const limite = i.status === 'disponivel' || i.status === 'solicitado'
          ? LP.fmt.data(LP.dataLimite(i)) + '<span class="sub' + (dias <= 7 ? ' warn-text' : '') + '">' + (dias < 0 ? 'vencido' : dias === 0 ? 'vence hoje' : 'faltam ' + dias + ' dias') + '</span>'
          : '<span class="muted">—</span>';
        const acoes = [];
        if (i.status === 'solicitado' || i.status === 'disponivel') acoes.push('<a class="btn btn-ghost btn-sm" href="#/secretaria/devolucao/' + i.id + '">Devolver</a>');
        if (i.status === 'abandonado') acoes.push('<a class="btn btn-ghost btn-sm" href="#/secretaria/destinacao/' + i.id + '">Destinar</a>');
        if (i.status === 'devolvido' || i.status === 'destinado') acoes.push('<a class="btn btn-ghost btn-sm" href="#/secretaria/item/' + i.id + '">' + I('history', 15) + 'Histórico</a>');
        acoes.push('<a class="icon-btn icon-btn-box" href="#/secretaria/editar/' + i.id + '" title="Editar ' + E(i.id) + '" aria-label="Editar ' + E(i.nome) + '">' + I('edit', 16) + '</a>');
        acoes.push('<button type="button" class="icon-btn icon-btn-box btn-danger-ghost" data-action="remover-item" data-id="' + i.id + '" title="Remover ' + E(i.id) + '" aria-label="Remover ' + E(i.nome) + '">' + I('trash', 16) + '</button>');
        return '<tr><td class="td-full"><a class="cell-link" href="#/secretaria/item/' + i.id + '">' + itemCell(i) + '</a></td><td data-label="Status">' + LP.statusChip(i.status) + '</td><td data-label="Local" class="td-wrap">' + E(i.local) + '</td><td data-label="Entrada">' + LP.fmt.data(i.entrada) + '</td><td data-label="Data limite">' + limite + '</td><td class="ta-r td-full"><div class="row-actions">' + acoes.join('') + '</div></td></tr>';
      }).join('') +
      (itens.length ? '' : '<tr><td colspan="6" class="muted ta-c td-full">Nenhum item com esses filtros.</td></tr>') +
      '</tbody></table></div>';
    return layout('itens', 'Itens', 'Tudo que passou pela secretaria, do cadastro à saída', table,
      '<a class="btn btn-primary" href="#/cadastrar">' + I('plus', 18) + 'Cadastrar item</a>');
  };
  LP.actions['g-filtro'] = function (el) { LP.gui.filtroStatus = el.dataset.status; LP.render(); };
  LP.inputs['g-cat'] = function (el) { LP.gui.filtroCat = el.value; LP.render(); };
  LP.inputs['g-periodo'] = function (el) { LP.gui.filtroPeriodo = el.value; LP.render(); };
  LP.inputs['g-busca'] = function (el) { LP.gui.busca = el.value; LP.render({ keepFocus: '[data-input="g-busca"]' }); };
  LP.actions['g-limpar-filtros'] = function () { Object.assign(LP.gui, { filtroStatus: '', filtroCat: '', filtroPeriodo: '', busca: '' }); LP.render(); };

  /* ---------- Detalhe e histórico do item para o gestor (RF21) ---------- */
  LP.views.g_item = function (p) {
    const g = guard(); if (g) return g;
    const it = p.id && LP.store.item(p.id);
    if (!it) {
      return layout('itens', 'Item não encontrado', '',
        '<div class="card empty"><img src="assets/mascote.webp" alt="" width="96" height="96"><h3>Cadastro não encontrado</h3><p>Esse item pode ter sido removido.</p><a class="btn btn-primary" href="#/secretaria/itens">Voltar aos itens</a></div>',
        '', '#/secretaria/itens');
    }
    const blocos = [];
    blocos.push('<div class="card card-pad"><h2 class="card-title">Entrada</h2><dl class="facts facts-compact">' +
      '<div><dt>Data e hora</dt><dd>' + LP.fmt.dataHora(it.entrada) + '</dd></div>' +
      '<div><dt>Cadastrado por</dt><dd>' + E(it.cadastradoPor.nome) + ' · ' + E(it.cadastradoPor.matricula) + '</dd></div>' +
      '<div><dt>Achado em</dt><dd>' + E(it.local) + ', ' + LP.fmt.dataHora(it.achadoEm) + '</dd></div>' +
      '</dl></div>');

    if (it.status === 'solicitado' && it.solicitacao) {
      const sol = it.solicitacao;
      blocos.push('<div class="card card-pad"><h2 class="card-title">Solicitação ativa</h2><dl class="facts facts-compact">' +
        '<div><dt>Tipo</dt><dd>' + (sol.tipo === 'reaproveitamento' ? 'Reaproveitamento' : 'Retirada') + '</dd></div>' +
        '<div><dt>Solicitante</dt><dd>' + E(sol.nome) + ' · ' + E(sol.matricula) + '</dd></div>' +
        (sol.email ? '<div><dt>E-mail</dt><dd>' + E(sol.email) + '</dd></div>' : '') +
        '<div><dt>Pedido em</dt><dd>' + LP.fmt.dataHora(sol.em) + '</dd></div>' +
        '<div><dt>Situação</dt><dd>' + (sol.estado === 'aprovada' ? 'Aprovada' : 'Pendente') + '</dd></div>' +
        '</dl><div class="form-actions mt"><a class="btn btn-ghost btn-sm" href="#/secretaria/solicitacoes">Abrir solicitações</a></div></div>');
    }

    if (it.devolucao) {
      const d = it.devolucao;
      blocos.push('<div class="card card-pad"><h2 class="card-title">' + (d.tipo === 'reaproveitamento' ? 'Entrega de reaproveitamento' : 'Devolução registrada') + '</h2><dl class="facts facts-compact">' +
        '<div><dt>Retirado por</dt><dd>' + E(d.nome) + ' · ' + E(d.matricula) + '</dd></div>' +
        '<div><dt>Critério</dt><dd>' + E(d.criterio) + '</dd></div>' +
        (d.obs ? '<div><dt>Observação</dt><dd>' + E(d.obs) + '</dd></div>' : '') +
        '<div><dt>Data e hora</dt><dd>' + LP.fmt.dataHora(d.em) + '</dd></div>' +
        '<div><dt>Gestor</dt><dd>' + E(d.gestor) + '</dd></div>' +
        '</dl></div>');
    }

    if (it.destinacao) {
      const dst = it.destinacao;
      blocos.push('<div class="card card-pad"><h2 class="card-title">Destinação final</h2><dl class="facts facts-compact">' +
        '<div><dt>Destino</dt><dd>' + E(LP.DESTINOS[dst.tipo].nome) + '</dd></div>' +
        (dst.destinatario ? '<div><dt>Para</dt><dd>' + E(dst.destinatario) + '</dd></div>' : '') +
        '<div><dt>Data</dt><dd>' + LP.fmt.data(dst.em) + '</dd></div>' +
        '<div><dt>Justificativa</dt><dd>' + E(dst.justificativa) + '</dd></div>' +
        '<div><dt>Gestor</dt><dd>' + E(dst.gestor) + '</dd></div>' +
        '</dl></div>');
    }

    if (Array.isArray(it.historicoRecusas) && it.historicoRecusas.length) {
      blocos.push('<div class="card card-pad"><h2 class="card-title">Recusas anteriores</h2><ul class="editable">' +
        it.historicoRecusas.slice().reverse().map(function (r) {
          return '<li><div><strong>' + E(r.nome) + ' (' + E(r.matricula) + ')</strong><span class="sub">' +
            LP.fmt.dataHora(r.recusadaEm || r.em) + ' · ' + E(r.motivo) + '</span></div></li>';
        }).join('') + '</ul></div>');
    }

    const acoes = ['<a class="btn btn-ghost" href="#/secretaria/editar/' + it.id + '">' + I('edit', 16) + 'Editar</a>'];
    if (it.status === 'solicitado' || it.status === 'disponivel') {
      acoes.push('<a class="btn btn-primary" href="#/secretaria/devolucao/' + it.id + '">' + I('hand', 16) + 'Registrar entrega</a>');
    } else if (it.status === 'abandonado') {
      acoes.push('<a class="btn btn-primary" href="#/secretaria/destinacao/' + it.id + '">' + I('box', 16) + 'Destinar</a>');
    }
    acoes.push('<button type="button" class="btn btn-ghost btn-danger-ghost" data-action="remover-item" data-id="' + it.id + '">' + I('trash', 16) + 'Remover cadastro</button>');

    const painel = '<div class="form">' + blocos.join('') +
      '<div class="card card-pad"><h2 class="card-title">Ações</h2><div class="form-actions mt">' + acoes.join('') + '</div></div></div>';

    return layout('itens', it.id + ' · ' + E(it.nome), 'Registro de movimentação e histórico',
      '<div class="g-two"><div>' + resumo(it) + '</div>' + painel + '</div>', '', '#/secretaria/itens');
  };

  /* ---------- Editar / Remover item (RF06, RF02) ---------- */
  LP.editDraft = LP.editDraft || {};
  function toLocalInput(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  function capturarEdit(form) {
    const f = form.elements;
    Object.assign(LP.editDraft, {
      id: form.dataset.id,
      nome: f.nome.value,
      descricao: f.descricao.value,
      local: f.local.value,
      achadoEm: f.achadoEm.value,
      sensivel: f.sensivel.checked,
      categoria: (form.querySelector('[name=categoria]:checked') || {}).value
    });
  }

  LP.views.g_editar = function (p) {
    const g = guard(); if (g) return g;
    const it = p.id && LP.store.item(p.id);
    if (!it) {
      return layout('itens', 'Item não encontrado', '',
        '<div class="card empty"><img src="assets/mascote.webp" alt="" width="96" height="96"><h3>Cadastro não encontrado</h3><p>Esse item pode ter sido removido.</p><a class="btn btn-primary" href="#/secretaria/itens">Voltar aos itens</a></div>',
        '', '#/secretaria/itens');
    }
    if (LP.editDraft.id !== it.id) {
      LP.editDraft = {
        id: it.id,
        nome: it.nome,
        categoria: it.categoria,
        descricao: it.descricao,
        local: it.local,
        achadoEm: toLocalInput(it.achadoEm),
        foto: it.foto || null,
        sensivel: !!it.sensivel
      };
    }
    const d = LP.editDraft;
    const agora = toLocalInput(new Date().toISOString());
    const fotoBloco = d.foto
      ? '<div class="photo-preview">' +
        '<button type="button" class="photo-preview-frame" data-action="abrir-foto" data-src="' + E(d.foto) + '" data-title="' + E(d.nome || 'Foto do item') + '" aria-label="Ampliar foto">' +
        '<img src="' + E(d.foto) + '" alt="Foto atual do item">' +
        '<span class="thumb-zoom-hint" aria-hidden="true">' + I('zoomIn', 15) + '<span>Ampliar</span></span>' +
        '</button>' +
        '<div class="photo-preview-bar"><div class="photo-preview-actions">' +
        '<label class="btn btn-ghost btn-sm photo-change-btn">' + I('camera', 15) + 'Trocar<input type="file" accept="image/jpeg,image/png,image/webp" data-input="edit-foto" class="sr-only"></label>' +
        '<button type="button" class="btn btn-ghost btn-sm photo-remove-btn" data-action="edit-remover-foto">' + I('trash', 15) + 'Remover</button>' +
        '</div></div></div>'
      : '<label class="photo-drop">' + I('camera', 30) + '<strong>Adicionar foto</strong><span>Opcional · JPG, PNG ou WebP até 13 MB</span>' +
        '<input type="file" accept="image/jpeg,image/png,image/webp" data-input="edit-foto" class="sr-only"></label>';

    const form = '<form class="card card-pad form" data-form="editar-item" data-id="' + it.id + '" novalidate>' +
      '<h2 class="card-title">Dados do cadastro</h2>' +
      fotoBloco +
      '<label class="field"><span>Nome do item <em>*</em></span><input name="nome" maxlength="60" value="' + E(d.nome || '') + '" required></label>' +
      '<fieldset class="field"><legend>Categoria <em>*</em></legend><div class="cat-grid">' +
      LP.categorias().map(function (c) {
        return '<label class="cat-opt" style="--tile:' + c.cor + ';--ink-tile:' + c.tinta + '"><input type="radio" name="categoria" value="' + E(c.id) + '"' + (d.categoria === c.id ? ' checked' : '') + ' required>' +
          '<span>' + I(LP.catIcon(c.id), 22) + E(c.nome) + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<label class="field"><span>Descrição <em>*</em></span><textarea name="descricao" rows="3" maxlength="280" required>' + E(d.descricao || '') + '</textarea></label>' +
      '<div class="grid-2">' +
      '<label class="field"><span>Onde achou <em>*</em></span><select name="local" required><option value="">Escolha o local</option>' +
      LP.opcoesLocais(d.local) + '</select></label>' +
      '<label class="field"><span>Quando achou <em>*</em></span><input type="datetime-local" name="achadoEm" max="' + agora + '" value="' + E(d.achadoEm || agora) + '" required></label>' +
      '</div>' +
      '<label class="check"><input type="checkbox" name="sensivel"' + (d.sensivel ? ' checked' : '') + '><span><b>Item de valor ou com dados pessoais</b><small>A foto não aparece no catálogo público, só a descrição.</small></span></label>' +
      '<div class="audit">' + I('history', 18) + '<p>A edição entra no histórico do item com <b>' + E(LP.store.state.sessao.nome) + '</b> como responsável.</p></div>' +
      '<p class="form-error" data-error hidden></p>' +
      '<div class="form-actions">' +
      '<button type="button" class="btn btn-ghost btn-danger-ghost" data-action="remover-item" data-id="' + it.id + '">' + I('trash', 16) + 'Remover cadastro</button>' +
      '<a class="btn btn-ghost" href="#/secretaria/itens" data-action="cancelar-editar">Cancelar</a>' +
      '<button class="btn btn-primary" type="submit">' + I('check', 18) + 'Salvar alterações</button>' +
      '</div></form>';

    return layout('itens', 'Editar ' + it.id, 'Corrija dados incorretos ou remova um cadastro duplicado',
      '<div class="g-two"><div>' + resumo(it) + '</div>' + form + '</div>', '', '#/secretaria/itens');
  };

  LP.inputs['edit-foto'] = function (el) {
    const file = el.files && el.files[0];
    if (!file) return;
    const form = el.form || el.closest('form');
    if (form) capturarEdit(form);
    LP.lerFotoArquivo(file,
      function (dataUrl) {
        LP.editDraft.foto = dataUrl;
        LP.render();
      },
      function (resized) {
        LP.editDraft.foto = resized;
        const previewImg = document.querySelector('.photo-preview-frame img');
        const previewBtn = document.querySelector('.photo-preview-frame');
        if (previewImg) previewImg.src = resized;
        if (previewBtn) previewBtn.dataset.src = resized;
      },
      function (msg, clearPreview) {
        el.value = '';
        if (clearPreview) { LP.editDraft.foto = null; LP.render(); }
        LP.toast(msg, 'error');
      }
    );
  };
  LP.actions['edit-remover-foto'] = function (el) {
    const form = el.closest('form');
    if (form) capturarEdit(form);
    LP.editDraft.foto = null;
    LP.render();
  };
  LP.actions['cancelar-editar'] = function () { LP.editDraft = {}; };

  LP.forms['editar-item'] = function (form) {
    capturarEdit(form);
    const d = LP.editDraft, err = form.querySelector('[data-error]');
    const faltando = [];
    if (!d.nome || !d.nome.trim()) faltando.push('nome');
    if (!d.categoria) faltando.push('categoria');
    if (!d.descricao || !d.descricao.trim()) faltando.push('descrição');
    if (!d.local) faltando.push('local');
    if (!d.achadoEm) faltando.push('data');
    form.querySelectorAll('.invalid').forEach(function (n) { n.classList.remove('invalid'); });
    if (faltando.length) {
      err.textContent = 'Falta preencher: ' + faltando.join(', ') + '.';
      err.hidden = false;
      ['nome', 'descricao', 'local'].forEach(function (n) { if (!form.elements[n].value.trim()) form.elements[n].classList.add('invalid'); });
      return;
    }
    LP.store.editarItem(form.dataset.id, {
      nome: d.nome.trim(),
      categoria: d.categoria,
      descricao: d.descricao.trim(),
      local: d.local,
      achadoEm: new Date(d.achadoEm).toISOString(),
      foto: d.foto,
      sensivel: d.sensivel
    });
    LP.editDraft = {};
    LP.toast('Cadastro atualizado.');
    LP.go('#/secretaria/itens');
  };

  LP.actions['remover-item'] = function (el) {
    const it = LP.store.item(el.dataset.id);
    if (!it) return;
    const avisoSol = it.status === 'solicitado' && it.solicitacao
      ? '<div class="notice notice-wait">' + I('info', 18) + '<div><strong>Solicitação ativa</strong><p>Este item tem uma solicitação de ' + E(it.solicitacao.nome) + ' que também será removida.</p></div></div>'
      : '';
    LP.confirm({
      title: 'Remover cadastro?',
      body: '<p>O item <b>' + E(it.nome) + '</b> (<b>' + E(it.id) + '</b>) será excluído permanentemente do sistema. Use esta opção apenas para cadastros duplicados ou incorretos.</p>' + avisoSol,
      ok: 'Remover',
      danger: true,
      onOk: function () {
        LP.store.removerItem(it.id);
        if (LP.editDraft && LP.editDraft.id === it.id) LP.editDraft = {};
        LP.toast('Cadastro ' + it.id + ' removido.', 'info');
        LP.go('#/secretaria/itens');
      }
    });
  };

  /* ---------- Configurações (RF16, RF06) ---------- */
  LP.views.g_config = function () {
    const g = guard(); if (g) return g;
    const c = LP.store.state.config;
    const content = '<div class="g-cols">' +
      '<form class="card card-pad form" data-form="config" novalidate>' +
      '<h2 class="card-title">Prazo de permanência</h2>' +
      '<p class="hint">Quantos dias um item fica na secretaria antes de virar “Abandonado”. Segue as regras da direção do CI.</p>' +
      '<label class="field field-inline"><input type="number" name="prazoDias" min="7" max="365" value="' + c.prazoDias + '" required><span>dias</span></label>' +
      '<p class="muted small">Hoje a secretaria guarda por cerca de dois períodos letivos. O valor padrão ainda será definido com a direção.</p>' +
      '<h2 class="card-title">Atendimento para retirada</h2>' +
      '<label class="field"><span>Horário</span><input name="horario" value="' + E(c.horario) + '"></label>' +
      '<label class="field"><span>Local</span><input name="localRetirada" value="' + E(c.localRetirada) + '"></label>' +
      '<div class="audit">' + I('history', 18) + '<p>Verificação automática de prazos: última execução em <b>' + LP.fmt.dataHora(c.ultimaVerificacao) + '</b>. Roda pelo menos uma vez por dia.</p></div>' +
      '<div class="form-actions"><button type="button" class="btn btn-ghost" data-action="rodar-verificacao">Rodar verificação agora</button><button class="btn btn-primary" type="submit">Salvar</button></div>' +
      '</form>' +
      '<div class="card card-pad">' +
      '<h2 class="card-title">Critérios de conferência</h2>' +
      '<p class="hint">Opções que aparecem ao registrar uma devolução. A secretaria pode ajustar a lista.</p>' +
      '<ul class="editable">' + c.criterios.map(function (cr, idx) {
        return '<li><span>' + I('check', 16) + E(cr) + '</span><button type="button" class="icon-btn" data-action="rm-criterio" data-idx="' + idx + '" aria-label="Remover ' + E(cr) + '">' + I('x', 16) + '</button></li>';
      }).join('') + '</ul>' +
      '<form class="add-row" data-form="add-criterio"><input name="novo" placeholder="Novo critério" maxlength="60"><button class="btn btn-ghost btn-sm" type="submit">' + I('plus', 16) + 'Adicionar</button></form>' +
      '<h2 class="card-title mt">Categorias</h2>' +
      '<p class="hint">Opções mostradas no cadastro e nos filtros do catálogo.</p>' +
      '<ul class="editable">' + LP.categorias().map(function (k) {
        return '<li><span><span class="cat-dot" style="--tile:' + k.cor + ';--ink-tile:' + k.tinta + '">' + I(LP.catIcon(k.id), 15) + '</span>' + E(k.nome) + '</span>' +
          '<div class="editable-actions">' +
          '<button type="button" class="icon-btn" data-action="edit-categoria" data-id="' + E(k.id) + '" aria-label="Editar ' + E(k.nome) + '">' + I('edit', 16) + '</button>' +
          (k.id !== 'outros' ? '<button type="button" class="icon-btn" data-action="rm-categoria" data-id="' + E(k.id) + '" aria-label="Remover ' + E(k.nome) + '">' + I('x', 16) + '</button>' : '') +
          '</div></li>';
      }).join('') + '</ul>' +
      '<form class="add-row" data-form="add-categoria"><input name="nova" placeholder="Nova categoria" maxlength="40"><button class="btn btn-ghost btn-sm" type="submit">' + I('plus', 16) + 'Adicionar</button></form>' +
      '</div></div>';
    return layout('config', 'Configurações', 'Regras do achados e perdidos do CI', content);
  };

  LP.forms.config = function (form) {
    const f = form.elements, dias = parseInt(f.prazoDias.value, 10);
    if (!(dias >= 7 && dias <= 365)) { LP.toast('O prazo deve ficar entre 7 e 365 dias.', 'error'); return; }
    LP.store.salvarConfig({ prazoDias: dias, horario: f.horario.value.trim() || LP.CONFIG_PADRAO.horario, localRetirada: f.localRetirada.value.trim() || LP.CONFIG_PADRAO.localRetirada });
    const n = LP.store.verificarPrazos();
    LP.toast('Configurações salvas.' + (n ? ' ' + n + (n === 1 ? ' item passou' : ' itens passaram') + ' para Abandonado.' : ''));
    LP.render();
  };
  LP.actions['rodar-verificacao'] = function () {
    const n = LP.store.verificarPrazos();
    LP.toast(n ? n + (n === 1 ? ' item marcado' : ' itens marcados') + ' como Abandonado.' : 'Nenhum item venceu desde a última verificação.', 'info');
    LP.render();
  };
  LP.forms['add-criterio'] = function (form) {
    const v = form.novo.value.trim();
    if (!v) return;
    const c = LP.store.state.config;
    if (c.criterios.indexOf(v) < 0) LP.store.salvarConfig({ criterios: c.criterios.concat([v]) });
    LP.render();
  };
  LP.actions['rm-criterio'] = function (el) {
    const c = LP.store.state.config;
    if (c.criterios.length <= 1) { LP.toast('Mantenha pelo menos um critério.', 'error'); return; }
    LP.store.salvarConfig({ criterios: c.criterios.filter(function (_, i) { return i !== Number(el.dataset.idx); }) });
    LP.render();
  };

  LP.forms['add-categoria'] = function (form) {
    const res = LP.store.adicionarCategoria(form.nova.value);
    if (!res.ok) { LP.toast(res.error, 'error'); return; }
    LP.toast('Categoria adicionada.');
    LP.render();
  };

  LP.actions['edit-categoria'] = function (el) {
    const cat = LP.categorias().find(function (c) { return c.id === el.dataset.id; });
    if (!cat) return;
    LP.confirm({
      title: 'Renomear categoria',
      body: '<label class="field"><span>Nome da categoria <em>*</em></span><input name="nome" maxlength="40" value="' + E(cat.nome) + '" required></label>',
      ok: 'Salvar',
      onOk: function (box) {
        const res = LP.store.renomearCategoria(cat.id, box.querySelector('[name=nome]').value);
        if (!res.ok) { LP.toast(res.error, 'error'); return; }
        LP.toast('Categoria atualizada.');
        LP.render();
      }
    });
  };

  LP.actions['rm-categoria'] = function (el) {
    const cat = LP.categorias().find(function (c) { return c.id === el.dataset.id; });
    if (!cat) return;
    const emUso = LP.store.state.itens.filter(function (i) { return i.categoria === cat.id; }).length;
    function executar() {
      const res = LP.store.removerCategoria(cat.id);
      if (!res.ok) { LP.toast(res.error, 'error'); return; }
      LP.toast(res.movidos ? 'Categoria removida. ' + res.movidos + (res.movidos === 1 ? ' item movido' : ' itens movidos') + ' para Outros.' : 'Categoria removida.', 'info');
      LP.render();
    }
    if (emUso > 0) {
      LP.confirm({
        title: 'Remover categoria?',
        body: '<p>Existem <b>' + emUso + '</b> ' + (emUso === 1 ? 'item cadastrado' : 'itens cadastrados') + ' em <b>' + E(cat.nome) + '</b>. Ao remover, ' + (emUso === 1 ? 'ele será movido' : 'eles serão movidos') + ' para <b>Outros</b>.</p>',
        ok: 'Remover',
        danger: true,
        onOk: executar
      });
      return;
    }
    executar();
  };
})(window.LP);
