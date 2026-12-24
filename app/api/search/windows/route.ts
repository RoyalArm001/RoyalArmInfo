// Downloads a safe, reliable Windows .cmd helper using UTF-16LE Base64
// PowerShell -EncodedCommand so cmd.exe never breaks on quotes or Armenian UTF-8.
// Also creates desktop shortcuts without changing OS registry policies.

const labels = {
  hy: {
    title: "Որոնման դյուրանցումներ",
    ask: "Ստեղծե՞լ դյուրանցումներ աշխատասեղանի այս պանակում։",
    detail: "Դյուրանցումները կբացեն որոնման էջը։ Նոր ներդիրի (New Tab) համար օգտագործեք կայքի Extension ZIP-ը։",
    done: "Պատրաստ է։ Բացեք ցանկալի դյուրանցումը։ Հեռացնելու համար ջնջեք պանակը։",
    failed: "Տեղադրումը չավարտվեց։ Ստուգեք աշխատասեղանի պանակը։",
    defaultBrowser: "Հիմնական բրաուզեր",
  },
  en: {
    title: "Search shortcuts",
    ask: "Create shortcuts in this desktop folder?",
    detail: "Shortcuts open Search. To replace the New Tab page, load the Extension ZIP from the wizard.",
    done: "Ready. Open the shortcut for your browser. To uninstall, delete the folder.",
    failed: "Setup could not finish. Check your desktop folder.",
    defaultBrowser: "Default browser",
  },
  ru: {
    title: "Ярлыки поиска",
    ask: "Создать ярлыки в этой папке на рабочем столе?",
    detail: "Ярлыки откроют поиск. Для новой вкладки (New Tab) установите ZIP-расширение со страницы настройки.",
    done: "Готово. Откройте ярлык нужного браузера. Для удаления сотрите папку.",
    failed: "Установка не завершена. Проверьте папку на рабочем столе.",
    defaultBrowser: "Браузер по умолчанию",
  },
};

function buildPowerShell(lang: keyof typeof labels): string {
  const t = labels[lang];
  return [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.Windows.Forms",
    `$title = '${t.title}'`,
    `$url = 'https://ai.royalarm.uk/${lang}'`,
    "$nl = [Environment]::NewLine",
    "try {",
    "  $folder = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Search - ai.royalarm.uk'",
    "  $apps = [ordered]@{",
    "    'Google Chrome'='Google\\Chrome\\Application\\chrome.exe'",
    "    'Microsoft Edge'='Microsoft\\Edge\\Application\\msedge.exe'",
    "    'Mozilla Firefox'='Mozilla Firefox\\firefox.exe'",
    "    'Brave'='BraveSoftware\\Brave-Browser\\Application\\brave.exe'",
    "    'Opera'='Opera\\opera.exe'",
    "    'Vivaldi'='Vivaldi\\Application\\vivaldi.exe'",
    "    'Yandex Browser'='Yandex\\YandexBrowser\\Application\\browser.exe'",
    "    'Chromium'='Chromium\\Application\\chrome.exe'",
    "  }",
    "  $roots = @($env:ProgramW6432, $env:ProgramFiles, [Environment]::GetEnvironmentVariable('ProgramFiles(x86)'), $env:LOCALAPPDATA, (Join-Path $env:LOCALAPPDATA 'Programs'))",
    "  $found = [ordered]@{}",
    "  foreach ($app in $apps.GetEnumerator()) {",
    "    foreach ($root in $roots) {",
    "      if (!$root) { continue }",
    "      $exe = Join-Path $root $app.Value",
    "      if (Test-Path -LiteralPath $exe -PathType Leaf) { $found[$app.Key] = $exe; break }",
    "    }",
    "  }",
    `  $names = @('${t.defaultBrowser}') + @($found.Keys)`,
    `  $msg = '${t.ask}' + $nl + $folder + $nl + $nl + ($names -join ', ') + $nl + $url + $nl + $nl + '${t.detail}'`,
    "  $ans = [Windows.Forms.MessageBox]::Show($msg, $title, 'YesNo', 'Question', 'Button2')",
    "  if ($ans -ne 'Yes') { exit 0 }",
    "  $dir = [IO.Directory]::CreateDirectory($folder)",
    "  if ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected folder link' }",
    "  $shell = New-Object -ComObject WScript.Shell",
    "  $urlFile = Join-Path $folder 'Search.url'",
    "  if (!(Test-Path -LiteralPath $urlFile)) { $l = $shell.CreateShortcut($urlFile); $l.TargetPath = $url; $l.Save() }",
    "  foreach ($app in $found.GetEnumerator()) {",
    "    $lnk = Join-Path $folder ($app.Key + '.lnk')",
    "    if (!(Test-Path -LiteralPath $lnk)) { $l = $shell.CreateShortcut($lnk); $l.TargetPath = $app.Value; $l.Arguments = $url; $l.Description = $url; $l.Save() }",
    "  }",
    `  [void][Windows.Forms.MessageBox]::Show('${t.done}' + $nl + $folder, $title, 'OK', 'Information')`,
    "} catch {",
    `  [void][Windows.Forms.MessageBox]::Show('${t.failed}' + $nl + $_.Exception.Message, $title, 'OK', 'Error')`,
    "  exit 1",
    "}",
  ].join("\n");
}

function setup(lang: keyof typeof labels, preview = false) {
  const ps = buildPowerShell(lang);
  if (preview) return ps;
  // PowerShell -EncodedCommand expects UTF-16LE Base64 (immune to cmd.exe quoting/UTF-8 issues).
  const encoded = Buffer.from(ps, "utf16le").toString("base64");
  return [
    "@echo off",
    "setlocal",
    "echo Starting Search setup (ai.royalarm.uk)...",
    `"%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -STA -EncodedCommand ${encoded}`,
    "if errorlevel 1 pause",
    "exit /b",
    "",
  ].join("\r\n");
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const langParam = params.get("lang");
  const lang = langParam === "en" || langParam === "ru" ? langParam : "hy";
  const preview = params.get("preview") === "1";
  return new Response(setup(lang, preview), {
    headers: {
      "Content-Type": preview ? "text/plain; charset=utf-8" : "application/octet-stream",
      "Content-Disposition": preview ? "inline" : 'attachment; filename="Search-Setup.cmd"',
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    },
  });
}
