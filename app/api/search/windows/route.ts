// Keep the downloadable file self-contained. Only these fixed translations enter
// the command. Never interpolate the request URL, Host or arbitrary query values.
const labels = {
  hy: {
    title: "Որոնման դյուրանցումներ",
    ask: "Ստեղծե՞լ դյուրանցումներ աշխատասեղանի այս պանակում։",
    detail: "Դյուրանցումները կբացեն որոնման էջը։ Բրաուզերների կարգավորումները չեն փոխվի։",
    done: "Պատրաստ է։ Բացեք ցանկալի դյուրանցումը։ Հեռացնելու համար ջնջեք ստեղծված դյուրանցումները։",
    failed: "Տեղադրումը չավարտվեց։ Ստուգեք աշխատասեղանի պանակը։",
    defaultBrowser: "Հիմնական բրաուզեր",
  },
  en: {
    title: "Search shortcuts",
    ask: "Create shortcuts in this desktop folder?",
    detail: "The shortcuts open Search. Browser settings stay unchanged.",
    done: "Ready. Open the shortcut for your browser. To uninstall, delete the new shortcuts.",
    failed: "Setup could not finish. Check your desktop folder.",
    defaultBrowser: "Default browser",
  },
  ru: {
    title: "Ярлыки поиска",
    ask: "Создать ярлыки в этой папке на рабочем столе?",
    detail: "Ярлыки откроют поиск. Настройки браузеров не изменятся.",
    done: "Готово. Откройте ярлык нужного браузера. Для удаления сотрите созданные ярлыки.",
    failed: "Установка не завершена. Проверьте папку на рабочем столе.",
    defaultBrowser: "Браузер по умолчанию",
  },
};

function setup(lang: keyof typeof labels) {
  const t = labels[lang];
  // Keep the command under the CMD limit of 8191 characters. Use ASCII
  // file names so a second run in another UI language reuses the same folder.
  const script = String.raw`
$ErrorActionPreference = 'Stop';
Add-Type -AssemblyName System.Windows.Forms;
$title = '${t.title}';
$url = 'https://ai.royalarm.uk/${lang}';
$nl = [Environment]::NewLine;
try {
  $folder = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Search - ai.royalarm.uk';
  $apps = [ordered]@{
    'Google Chrome'='Google\Chrome\Application\chrome.exe';
    'Microsoft Edge'='Microsoft\Edge\Application\msedge.exe';
    'Mozilla Firefox'='Mozilla Firefox\firefox.exe';
    'Brave'='BraveSoftware\Brave-Browser\Application\brave.exe';
    'Opera'='Opera\opera.exe';
    'Opera GX'='Opera GX\opera.exe';
    'Vivaldi'='Vivaldi\Application\vivaldi.exe';
    'Yandex Browser'='Yandex\YandexBrowser\Application\browser.exe';
    'Chromium'='Chromium\Application\chrome.exe';
    'LibreWolf'='LibreWolf\librewolf.exe';
    'Waterfox'='Waterfox\waterfox.exe';
    'Floorp'='Floorp\floorp.exe';
    'Zen'='Zen Browser\zen.exe';
    'Pale Moon'='Pale Moon\palemoon.exe';
    'DuckDuckGo'='DuckDuckGo\DuckDuckGo.exe';
  };
  $roots = @($env:ProgramW6432, $env:ProgramFiles, [Environment]::GetEnvironmentVariable('ProgramFiles(x86)'), $env:LOCALAPPDATA, (Join-Path $env:LOCALAPPDATA 'Programs'));
  $paths = @('HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths','HKLM:\Software\Microsoft\Windows\CurrentVersion\App Paths','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths');
  $found = [ordered]@{};
  foreach ($app in $apps.GetEnumerator()) {
    foreach ($root in $roots) {
      if (!$root) { continue };
      $exe = Join-Path $root $app.Value;
      if (Test-Path -LiteralPath $exe -PathType Leaf) { $found[$app.Key] = $exe; break };
    };
    if ($found.Contains($app.Key) -or $app.Key -in 'Chromium','Opera GX') { continue };
    $leaf = [IO.Path]::GetFileName($app.Value);
    foreach ($path in $paths) {
      $entry = Get-Item -LiteralPath (Join-Path $path $leaf) -ErrorAction SilentlyContinue;
      if (!$entry) { continue };
      $exe = ([string]$entry.GetValue('')).Trim([char]34);
      if ($exe -match '^[a-z]:\\' -and [IO.Path]::GetFileName($exe) -eq $leaf -and (Test-Path -LiteralPath $exe -PathType Leaf) -and $found.Values -notcontains $exe) {
        $found[$app.Key] = $exe;
        break;
      };
    };
  };
  $names = @('${t.defaultBrowser}') + @($found.Keys);
  $message = '${t.ask}' + $nl + $folder + $nl + $nl + ($names -join ', ') + $nl + $url + $nl + $nl + '${t.detail}';
  $answer = [Windows.Forms.MessageBox]::Show($message, $title, 'YesNo', 'Question', 'Button2');
  if ($answer -ne 'Yes') { exit 0 };
  $dir = [IO.Directory]::CreateDirectory($folder);
  if ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected folder link' };
  $shell = New-Object -ComObject WScript.Shell;
  $file = Join-Path $folder 'Search.url';
  if (!(Test-Path -LiteralPath $file)) {
    $link = $shell.CreateShortcut($file);
    $link.TargetPath = $url;
    $link.Save();
  };
  foreach ($app in $found.GetEnumerator()) {
    $file = Join-Path $folder ($app.Key + '.lnk');
    if (Test-Path -LiteralPath $file) { continue };
    $link = $shell.CreateShortcut($file);
    $link.TargetPath = $app.Value;
    $link.Arguments = $url;
    $link.Description = $url;
    $link.Save();
  };
  [void][Windows.Forms.MessageBox]::Show('${t.done}' + $nl + $folder, $title, 'OK', 'Information');
} catch {
  [void][Windows.Forms.MessageBox]::Show('${t.failed}' + $nl + $_.Exception.Message, $title, 'OK', 'Error');
  exit 1;
}`;
  const command = script.trim().replace(/\r?\n\s*/g, " ");
  return [
    "@echo off",
    "setlocal DisableDelayedExpansion",
    "chcp 65001 >nul",
    'cd /d "%SystemRoot%\\System32" || exit /b 1',
    "echo Search - ai.royalarm.uk",
    '"%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -NoLogo -NoProfile -STA -Command "' + command + '"',
    "if errorlevel 1 pause",
    "exit /b",
    "",
  ].join("\r\n");
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lang = params.get("lang");
  const preview = params.get("preview") === "1";
  return new Response(setup(lang === "en" || lang === "ru" ? lang : "hy"), {
    headers: {
      "Content-Type": preview ? "text/plain; charset=utf-8" : "application/octet-stream",
      "Content-Disposition": preview ? "inline" : 'attachment; filename="Search-Setup.cmd"',
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    },
  });
}
