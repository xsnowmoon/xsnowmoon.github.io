(function (global) {
  'use strict';

  var STORAGE_KEY = 'gengo_ssh_profiles';

  function trim(v) { return String(v == null ? '' : v).trim(); }

  function normalize(p) {
    p = p || {};
    return {
      name: trim(p.name),
      host: trim(p.host),
      user: trim(p.user),
      port: trim(p.port) === '' ? 22 : Number(p.port),
      keyPath: trim(p.keyPath),
      remoteDir: trim(p.remoteDir) || '~/work'
    };
  }

  function validate(profile) {
    var p = normalize(profile);
    var errors = [];
    if (!p.host) errors.push('ホスト名を入力してください');
    else if (!/^[A-Za-z0-9._-]+$/.test(p.host)) errors.push('ホスト名に使えない文字が含まれています（英数字・ドット・ハイフン・アンダースコアのみ）');
    if (!p.user) errors.push('ユーザー名を入力してください');
    else if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(p.user)) errors.push('ユーザー名の形式が正しくありません');
    if (!Number.isInteger(p.port) || p.port < 1 || p.port > 65535) errors.push('ポートは1〜65535の整数で入力してください');
    if (p.keyPath && /[\s'"`$;&|<>]/.test(p.keyPath)) errors.push('秘密鍵パスに空白や記号は使えません');
    if (/[\s'"`$;&|<>]/.test(p.remoteDir)) errors.push('リモート作業フォルダに空白や記号は使えません');
    return { ok: errors.length === 0, errors: errors, profile: p };
  }

  function shQuote(s) {
    s = String(s);
    if (/^[A-Za-z0-9_@%+=:,.\/~-]+$/.test(s)) return s;
    return "'" + s.replace(/'/g, "'\\''") + "'";
  }

  function safeFileName(name) {
    var f = trim(name) || 'main.py';
    return f.replace(/[\\/:*?"<>|]/g, '_');
  }

  function buildCommands(profile, fileName) {
    var p = normalize(profile);
    var file = safeFileName(fileName);
    var target = p.user + '@' + p.host;
    var sshOpts = (p.keyPath ? ' -i ' + shQuote(p.keyPath) : '') + (p.port !== 22 ? ' -p ' + p.port : '');
    var scpOpts = (p.keyPath ? ' -i ' + shQuote(p.keyPath) : '') + (p.port !== 22 ? ' -P ' + p.port : '');
    var dir = p.remoteDir.replace(/\/+$/, '');
    var remoteFile = dir + '/' + shQuote(file);
    var lines = [
      '# 接続（ターミナルで実行）',
      'ssh' + sshOpts + ' ' + target,
      '',
      '# リモートに作業フォルダを作る',
      'ssh' + sshOpts + ' ' + target + ' ' + shQuote('mkdir -p ' + dir),
      '',
      '# ファイルを送る（アップロード）',
      'scp' + scpOpts + ' ' + shQuote(file) + ' ' + target + ':' + dir + '/',
      '',
      '# リモートで実行する',
      'ssh' + sshOpts + ' ' + target + ' ' + shQuote('cd ' + dir + ' && python3 ' + file),
      '',
      '# 結果ファイルを持ち帰る（ダウンロード）',
      'scp' + scpOpts + ' ' + target + ':' + remoteFile + ' ./',
      '',
      '# フォルダごと同期する（rsync）',
      'rsync -avz' + (p.port !== 22 || p.keyPath ? ' -e ' + shQuote('ssh' + sshOpts) : '') + ' ./ ' + target + ':' + dir + '/',
      '',
      '# VS Code Remote-SSH 用 ~/.ssh/config（下のボタンで保存できます）',
      buildConfig(p)
    ];
    return lines.join('\n');
  }

  function buildConfig(profile) {
    var p = normalize(profile);
    var hostAlias = (p.name || p.host).replace(/[^A-Za-z0-9._-]/g, '-') || 'remote-host';
    var lines = [
      'Host ' + hostAlias,
      '    HostName ' + p.host,
      '    User ' + p.user,
      '    Port ' + p.port
    ];
    if (p.keyPath) lines.push('    IdentityFile ' + p.keyPath);
    return lines.join('\n');
  }

  var api = { buildCommands: buildCommands, buildConfig: buildConfig, validate: validate };
  global.GengoRemoteSsh = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }

  function loadProfiles() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list.map(normalize) : [];
    } catch (e) { return []; }
  }

  function saveProfiles(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  var GUIDE_HTML = [
    '<h3>この画面でできること</h3>',
    '<p>ブラウザ単体ではSSH接続そのものはできません。ここでは接続先プロファイルの保存と、ターミナルやVS Codeで使うコマンド・設定ファイルの生成を行います。生成したコマンドをコピーして、手元のターミナルに貼り付けて実行してください。</p>',
    '<h3>1. ラズパイ側でSSHを有効にする</h3>',
    '<ul>',
    '<li>ラズパイのターミナルで <code>sudo raspi-config</code> →「Interface Options」→「SSH」→「Yes」</li>',
    '<li>または <code>sudo systemctl enable --now ssh</code></li>',
    '<li>IPアドレスの確認: <code>hostname -I</code>（表示されたアドレスをホスト欄に入力しても構いません）</li>',
    '</ul>',
    '<h3>2. 鍵認証を作る（パスワード入力を省く）</h3>',
    '<ul>',
    '<li>手元のPCで <code>ssh-keygen -t ed25519</code>（保存先はそのままEnter）</li>',
    '<li><code>ssh-copy-id pi@raspberrypi.local</code> で公開鍵をラズパイへ送る</li>',
    '<li>秘密鍵のパス（例: <code>~/.ssh/id_ed25519</code>）を鍵パス欄に入力すると、生成コマンドに反映されます</li>',
    '</ul>',
    '<h3>3. VS Code Remote-SSH で接続する</h3>',
    '<ul>',
    '<li>VS Codeの拡張機能で「Remote - SSH」をインストールする</li>',
    '<li>下のボタンで保存した設定を <code>~/.ssh/config</code> に追記する</li>',
    '<li>コマンドパレット（Ctrl+Shift+P）で「Remote-SSH: Connect to Host」を選び、ホスト名を選ぶ</li>',
    '<li>接続できたら「フォルダーを開く」でリモート作業フォルダを開く</li>',
    '</ul>',
    '<h3>つながらないときの確認点</h3>',
    '<ul>',
    '<li>PCとラズパイが同じネットワーク（同じWi-Fi / LAN）にいるか</li>',
    '<li><code>ping raspberrypi.local</code> が返ってくるか（返らない場合はIPアドレスで試す）</li>',
    '<li>ポート22が開いているか、ラズパイ側でSSHサービスが動いているか（<code>systemctl status ssh</code>）</li>',
    '<li>ユーザー名・ホスト名の入力ミスがないか</li>',
    '</ul>'
  ].join('');

  function init() {
    var panel = $('sshPanel');
    if (!panel) return;
    var els = {
      name: $('sshName'), host: $('sshHost'), user: $('sshUser'), port: $('sshPort'),
      keyPath: $('sshKeyPath'), remoteDir: $('sshRemoteDir'), sel: $('sshProfileSel'),
      commands: $('sshCommands'), status: $('sshStatus'), guide: $('sshGuide'),
      fileName: $('sshFileName')
    };
    if (els.guide) els.guide.innerHTML = GUIDE_HTML;

    var profiles = loadProfiles();

    function readForm() {
      return normalize({
        name: els.name && els.name.value,
        host: els.host && els.host.value,
        user: els.user && els.user.value,
        port: els.port && els.port.value,
        keyPath: els.keyPath && els.keyPath.value,
        remoteDir: els.remoteDir && els.remoteDir.value
      });
    }

    function writeForm(p) {
      if (els.name) els.name.value = p.name || '';
      if (els.host) els.host.value = p.host || '';
      if (els.user) els.user.value = p.user || '';
      if (els.port) els.port.value = p.port == null ? 22 : p.port;
      if (els.keyPath) els.keyPath.value = p.keyPath || '';
      if (els.remoteDir) els.remoteDir.value = p.remoteDir || '~/work';
    }

    function refreshSelect(keepName) {
      if (!els.sel) return;
      els.sel.innerHTML = '';
      var placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = profiles.length ? '保存済みプロファイルを選択' : '保存済みプロファイルはありません';
      els.sel.appendChild(placeholder);
      profiles.forEach(function (p) {
        var opt = document.createElement('option');
        opt.value = p.name;
        opt.textContent = p.name + '（' + p.user + '@' + p.host + '）';
        els.sel.appendChild(opt);
      });
      if (keepName) els.sel.value = keepName;
    }

    function setStatus(msg, isError) {
      if (!els.status) return;
      els.status.textContent = msg || '';
      els.status.classList.toggle('ssh-status-error', !!isError);
      els.status.classList.toggle('ssh-status-ok', !!msg && !isError);
    }

    function update() {
      var result = validate(readForm());
      if (!result.ok) {
        if (els.commands) els.commands.textContent = '';
        setStatus(result.errors[0], true);
        return null;
      }
      var file = els.fileName ? els.fileName.value : 'main.py';
      if (els.commands) els.commands.textContent = buildCommands(result.profile, file);
      setStatus('', false);
      return result.profile;
    }

    ['sshName', 'sshHost', 'sshUser', 'sshPort', 'sshKeyPath', 'sshRemoteDir', 'sshFileName'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', update);
    });

    if (els.sel) els.sel.addEventListener('change', function () {
      var found = profiles.filter(function (p) { return p.name === els.sel.value; })[0];
      if (found) { writeForm(found); update(); setStatus('プロファイル「' + found.name + '」を読み込みました', false); }
    });

    var btnSave = $('btnSshSave');
    if (btnSave) btnSave.addEventListener('click', function () {
      var p = readForm();
      if (!p.name) p.name = p.host || 'remote';
      var result = validate(p);
      if (!result.ok) { setStatus(result.errors[0], true); return; }
      var idx = profiles.findIndex(function (x) { return x.name === p.name; });
      if (idx >= 0) profiles[idx] = p; else profiles.push(p);
      saveProfiles(profiles);
      refreshSelect(p.name);
      writeForm(p);
      update();
      setStatus('プロファイル「' + p.name + '」を保存しました（パスワードは保存されません）', false);
    });

    var btnDelete = $('btnSshDelete');
    if (btnDelete) btnDelete.addEventListener('click', function () {
      var name = (els.sel && els.sel.value) || readForm().name;
      if (!name) { setStatus('削除するプロファイルを選んでください', true); return; }
      profiles = profiles.filter(function (p) { return p.name !== name; });
      saveProfiles(profiles);
      refreshSelect('');
      setStatus('プロファイル「' + name + '」を削除しました', false);
    });

    var btnPreset = $('btnSshPresetPi');
    if (btnPreset) btnPreset.addEventListener('click', function () {
      writeForm({ name: 'raspberrypi', host: 'raspberrypi.local', user: 'pi', port: 22, keyPath: els.keyPath ? els.keyPath.value : '', remoteDir: '~/work' });
      update();
      setStatus('ラズパイの初期値を入力しました', false);
    });

    var btnCopy = $('btnSshCopyCmd');
    if (btnCopy) btnCopy.addEventListener('click', function () {
      var p = update();
      if (!p) return;
      var text = els.commands ? els.commands.textContent : '';
      function done() { setStatus('コマンドをコピーしました。ターミナルに貼り付けて実行してください', false); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { setStatus('コピーできませんでした。表示中のコマンドを選択してコピーしてください', true); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { setStatus('コピーできませんでした', true); }
        document.body.removeChild(ta);
      }
    });

    var btnDownload = $('btnSshDownloadConfig');
    if (btnDownload) btnDownload.addEventListener('click', function () {
      var p = update();
      if (!p) return;
      var blob = new Blob([buildConfig(p) + '\n'], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'ssh-config-' + (p.name || p.host).replace(/[^A-Za-z0-9._-]/g, '-') + '.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setStatus('設定ファイルを保存しました。~/.ssh/config に追記してください', false);
    });

    var btnUpload = $('btnSshUploadCmd');
    if (btnUpload) btnUpload.addEventListener('click', function () {
      var p = update();
      if (!p) return;
      var file = safeFileName(els.fileName ? els.fileName.value : '');
      var scpOpts = (p.keyPath ? ' -i ' + shQuote(p.keyPath) : '') + (p.port !== 22 ? ' -P ' + p.port : '');
      var cmd = 'scp' + scpOpts + ' ' + shQuote(file) + ' ' + p.user + '@' + p.host + ':' + p.remoteDir.replace(/\/+$/, '') + '/';
      if (els.commands) {
        els.commands.textContent = '# 現在のファイルを送る（ターミナルで実行）\n' + cmd + '\n\n' + buildCommands(p, file);
      }
      setStatus('アップロード用コマンドを先頭に表示しました', false);
    });

    refreshSelect('');
    if (!els.host || !els.host.value) {
      writeForm({ name: 'raspberrypi', host: 'raspberrypi.local', user: 'pi', port: 22, keyPath: '', remoteDir: '~/work' });
    }
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
