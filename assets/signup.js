(() => {
  const lists = {
    adsys: ['The ADSYs', 'Get the winners', 'Find out who wins the inaugural ADSYs.'],
    daily: ['ADSN Daily', 'Get the Daily', 'Get the business of advertising in your inbox every weekday.'],
    irl: ['ADSN IRL', 'Join the waitlist', 'Get event announcements and invitations.'],
    newsletter: ['ADSN Newsletter', 'Subscribe', 'Get new shows, stories and announcements from ADSN.']
  };
  const endpoint = document.currentScript.dataset.endpoint;
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
  *{box-sizing:border-box}
  dialog{width:min(440px,calc(100vw - 28px));max-height:90dvh;padding:clamp(24px,6vw,38px);border:0;border-radius:16px;background:#fff;color:#121212;font:16px/1.4 Inter,Arial,sans-serif;text-align:left;box-shadow:0 24px 100px #0004}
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
  #error{font-size:14px;color:#ad1319;margin:12px 0 0}
  </style><dialog aria-labelledby="title" aria-describedby="note">
  <button id="close" aria-label="Close">×</button><strong></strong>
  <h2 id="title" tabindex="-1"></h2><p id="note"></p>
  <form method="post">
    <label>Name<input name="name" required maxlength="100" autocomplete="name" pattern=".*\\S.*"></label>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
    <label>Company<input name="company" maxlength="120" autocomplete="organization" pattern=".*\\S.*"></label>
    <input name="website" hidden tabindex="-1" autocomplete="off">
    <button id="submit">Sign up</button><p role="alert" id="error"></p>
  </form></dialog>`;
  document.body.append(host);
  const $ = selector => root.querySelector(selector);
  const dialog = $('dialog'), form = $('form'), submit = $('#submit');
  let list, pending = false;
  $('#close').onclick = () => dialog.close();
  dialog.onclick = e => {
    const b = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) dialog.close();
  };
  document.querySelectorAll('[data-adsn]').forEach(button => {
    button.onclick = () => {
      button.closest('dialog')?.close();
      if (!pending) {
        list = button.dataset.adsn;
        form.reset(); form.hidden = false;
        const [label, title, note] = lists[list];
        $('strong').textContent = label;
        $('#title').textContent = submit.textContent = title;
        $('#note').textContent = note;
        $('#error').textContent = '';
        form.elements.company.required = list === 'irl';
        form.elements.company.parentElement.firstChild.textContent = list === 'irl' ? 'Company' : 'Company (optional)';
      }
      dialog.showModal(); form.elements.name.focus();
    };
  });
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
      $('#title').focus();
    } catch {
      $('#error').textContent = 'We couldn’t confirm your signup. Please try again.';
    } finally {
      pending = submit.disabled = false; submit.textContent = lists[list][1];
    }
  };
})();
