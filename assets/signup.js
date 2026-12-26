(() => {
  const lists = {
    adsys: ['The ADSYs', 'Who takes home an ADSY?', 'Get the winners in your inbox as we reveal them.', 'Send me the winners'],
    daily: ['ADSN Daily', 'Both sides of the table.', 'The biggest stories in advertising, through the lens of marketing and monetization. Three minutes every weekday.', 'Get the Daily free →'],
    irl: ['ADSN IRL', 'Get in the room.', 'Join the waitlist for our 2027 events. We’ll email you when spots open.', 'Join the waitlist'],
    newsletter: ['ADSN Newsletter', 'The week in ads, in one email.', 'Get the best of the show and the debates shaping the business of advertising.', 'Subscribe free']
  };
  const endpoint = document.currentScript.dataset.endpoint;
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  dialog{width:min(440px,calc(100vw - 28px));max-height:90dvh;padding:clamp(24px,6vw,38px);border:0;border-top:6px solid #c90912;border-radius:16px;background:#fff;color:#121212;font:16px/1.4 Inter,Arial,sans-serif;text-align:left;box-shadow:0 24px 100px #0004}
  dialog::backdrop{background:#09090cba}
  strong{display:block;letter-spacing:.12em;font-size:12px;text-transform:uppercase;color:#bd161c;padding-right:26px}
  h2{font-size:32px;line-height:1.06;letter-spacing:-.04em;margin:16px 0 10px}
  p{margin:0 0 20px;color:#494949}
  button,input{font:inherit;border-radius:7px}
  button{cursor:pointer;border:0;font-weight:700}
  #close{background:none;position:absolute;right:10px;top:10px;width:44px;height:44px;font-size:26px;color:#161616}
  label{display:block;font-weight:600;font-size:14px;margin-top:13px}
  input{width:100%;font-size:16px;font-weight:400;padding:12px;margin-top:5px;background:#fff;border:1px solid #bbb;color:#121212}
  #submit{width:100%;margin-top:20px;background:#c90912;color:white;padding:14px}
  :focus-visible{outline:3px solid #205ad6;outline-offset:2px}
  #submit:hover{background:#a70610}
  #submit:disabled{opacity:.7;cursor:progress}
  small{display:block;margin-top:10px;text-align:center;color:#585858}
  #error:empty{display:none}
  @media(max-height:660px){dialog{padding:18px 22px}h2{font-size:25px;margin:10px 0}label{margin-top:8px}p{margin-bottom:10px}input{padding:9px}#submit{margin-top:14px}}
  #error{font-size:14px;color:#ad1319;margin:12px 0 0}
  dialog.daily{background:#f6eee2;color:#112544;border:1px solid #11254445;border-top:5px solid #bc1917;border-radius:8px;font-family:ADSN,Arial,sans-serif}
  .daily strong{font-weight:800;color:#bc1917}
  .daily p{color:#112544}.daily #submit{background:#bc1917}
  #read{display:block;text-align:center;padding:12px;background:#112544;color:white;text-decoration:none;border-radius:6px;font-weight:700}
  #read[hidden],label[hidden]{display:none!important}
  </style><dialog aria-labelledby="title" aria-describedby="note">
  <button id="close" aria-label="Close">×</button><strong></strong>
  <h2 id="title" tabindex="-1"></h2><p id="note"></p>
  <form method="post">
    <label>Email<input name="email" type="email" autocapitalize="none" spellcheck="false" placeholder="you@company.com" required maxlength="254" autocomplete="email"></label>
    <label>Name<input name="name" required maxlength="100" autocomplete="name" pattern=".*\\S.*"></label>
    <label>Company<input name="company" maxlength="120" autocomplete="organization" pattern=".*\\S.*"></label>
    <input name="website" hidden tabindex="-1" autocomplete="off">
    <button id="submit">Sign up</button><small>Unsubscribe anytime.</small><p role="alert" id="error"></p>
  </form><a hidden id="read" href="/daily/">Read the latest Daily →</a></dialog>`;
  document.body.append(host);
  const $ = selector => root.querySelector(selector);
  const dialog = $('dialog'), form = $('form'), submit = $('#submit');
  let list, pending = false;
  $('#close').onclick = () => dialog.close();
  dialog.onclick = e => {
    const b = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) dialog.close();
  };
  function openSignup(button) {
    const next = button.dataset.adsn;
    if (pending && next !== list) return;
    button.closest('dialog')?.close();
    if (!pending) {
      if (list !== next) form.reset();
      list = next;
      form.hidden = false;
      const [label, title, note, action] = lists[list];
      $('strong').textContent = label;
      $('#title').textContent = title;
      submit.textContent = action;
      $('#note').textContent = note;
      $('#error').textContent = '';
      const daily = list === 'daily';
      dialog.classList.toggle('daily', daily);
      $('#read').hidden = true;
      if (daily) {
        $('#title').textContent = 'Both sides of the table.';
        $('#note').textContent = 'Three minutes on the business of ads, every weekday. Free.';
        submit.textContent = 'Get the Daily free';
      }
      for (const key of ['name', 'company']) {
        const field = form.elements.namedItem(key);
        field.disabled = field.parentElement.hidden = daily;
      }
      form.elements.namedItem('name').required = !daily;
      form.elements.company.required = list === 'irl';
      form.elements.company.parentElement.firstChild.textContent = list === 'irl' ? 'Company' : 'Company (optional)';
    }
    dialog.showModal();
    form.elements.email.focus({preventScroll:true});
    dialog.scrollTop = 0;
  }
  const defaultList = document.querySelector('button[data-adsn]')?.dataset.adsn;
  document.querySelectorAll('a[href="#newsletter"],[data-adsn]').forEach(button => {
    button.dataset.adsn ||= defaultList;
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openSignup(button);
    });
  });
  const openFromHash = () => {
    const link = document.querySelector('a[href="#newsletter"]');
    if (link && ['#newsletter','#subscribe'].includes(location.hash) && !dialog.open) openSignup(link);
  };
  window.addEventListener('hashchange',openFromHash);
  openFromHash();
  form.onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    pending = submit.disabled = true;
    submit.textContent = 'Signing up…'; $('#error').textContent = '';
    try {
      if (!endpoint) throw Error();
      const response = await fetch(endpoint, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...Object.fromEntries(new FormData(form)),list}),
        signal:AbortSignal.timeout(12000)
      });
      if (!response.ok || !(await response.json()).accepted) throw Error();
      form.reset(); form.hidden = true;
      $('#title').textContent = 'Check your inbox';
      $('#note').textContent = 'If you receive a confirmation email, follow the link to finish signing up for ' + lists[list][0] + '.';
      if (list === 'daily') {
        $('#note').textContent = 'If you get a confirmation email, tap the link to finish signing up for ADSN Daily.';
        $('#read').hidden = false;
      }
      $('#title').focus();
    } catch {
      $('#error').textContent = 'We couldn’t confirm your signup. Please try again.';
    } finally {
      pending = submit.disabled = false; submit.textContent = list === 'daily' ? 'Get the Daily free' : lists[list][3];
    }
  };
})();
