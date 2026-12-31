$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$passed = 0
$failed = 0

function Assert-Check {
  param(
    [string]$Name,
    [bool]$Condition,
    [string]$Detail = ''
  )
  if ($Condition) {
    Write-Host "PASS: $Name" -ForegroundColor Green
    $script:passed++
  } else {
    Write-Host "FAIL: $Name" -ForegroundColor Red
    if ($Detail) {
      Write-Host "      $Detail" -ForegroundColor Yellow
    }
    $script:failed++
  }
}

function Read-RepoFile {
  param([string]$RelativePath)
  return Get-Content -Path (Join-Path $root $RelativePath) -Raw -Encoding UTF8
}

# 1. Room code labels & 6-character generation across all 7 games
$dalmutiClient = Read-RepoFile 'components/dalmuti/DalmutiGameClient.tsx'
Assert-Check 'Dalmuti lobby label displays 6-digit room code' ($dalmutiClient.Contains('รหัสห้อง (6 หลัก)'))
Assert-Check 'Dalmuti lobby label has no 4-digit mismatch' (-not $dalmutiClient.Contains('รหัสห้อง (4 หลัก)'))
Assert-Check 'Dalmuti copyRoomId handles clipboard errors safely' ($dalmutiClient.Contains('navigator.clipboard?.writeText(roomId).catch'))

$homeClient = Read-RepoFile 'components/HomeClient.tsx'
Assert-Check 'HomeClient join form uses 6 OTP slots' ($homeClient.Contains("useState(['', '', '', '', '', ''])"))
Assert-Check 'HomeClient join form validates length 6' ($homeClient.Contains('roomId.length !== 6'))

$uiFiles = Get-ChildItem -Path (Join-Path $root 'components'), (Join-Path $root 'app') -Recurse -Include *.ts,*.tsx
$badLabels = @()
foreach ($file in $uiFiles) {
  $text = Get-Content -Path $file.FullName -Raw -Encoding UTF8
  if ($text -match '4 หลัก|4-digit|4 digit') {
    $badLabels += $file.FullName
  }
}
Assert-Check 'No UI files contain stale 4-digit room code text' ($badLabels.Count -eq 0) ($badLabels -join ', ')

$roomGenerators = @(
  'server/application/repositories/InMemoryRoomRepository.ts',
  'server/domain/codenames/roomManager.ts',
  'server/domain/dalmuti/roomManager.ts',
  'server/domain/exploding-kittens/roomManager.ts',
  'server/domain/forbidden/roomManager.ts',
  'server/domain/spyfall/roomManager.ts',
  'server/domain/tienlen/roomManager.ts'
)
foreach ($rel in $roomGenerators) {
  $content = Read-RepoFile $rel
  Assert-Check "$rel uses fixed 6-char room ID loop" ($content.Contains('for (let i = 0; i < 6; i++)'))
  Assert-Check "$rel does not use short-prone toString(36).substring(2, 8)" (-not $content.Contains('toString(36).substring(2, 8)'))
}

$ekRoomMgr = Read-RepoFile 'server/domain/exploding-kittens/roomManager.ts'
Assert-Check 'Exploding Kittens comment matches 6-character room code' (-not $ekRoomMgr.Contains('4-character room code'))

# 2. P2P connection robustness & error diagnostics
$peerSocket = Read-RepoFile 'utils/p2p/peerSocket.ts'
Assert-Check 'PeerSocket clears cached peerjs import rejection' ($peerSocket.Contains('this.peerModulePromise = null;'))
Assert-Check 'PeerSocket formats distinct PeerJS error types' (
  $peerSocket.Contains('formatPeerErrorMessage') -and
  $peerSocket.Contains("code === 'peer-unavailable'") -and
  $peerSocket.Contains("code === 'unavailable-id'") -and
  $peerSocket.Contains("code === 'browser-incompatible'") -and
  $peerSocket.Contains("code === 'ssl-unavailable'") -and
  $peerSocket.Contains("code === 'network'")
)
Assert-Check 'PeerSocket retries transient host open errors once' (
  $peerSocket.Contains('startHostPeerWithRetry') -and
  $peerSocket.Contains('const maxAttempts = 2;')
)
Assert-Check 'PeerSocket guards concurrent create_room attempts' ($peerSocket.Contains('createAttemptSeq'))
Assert-Check 'PeerSocket destroys failed host peer instances' ($peerSocket.Contains('destroyQuietly()'))
Assert-Check 'PeerSocket attempts reconnect on host disconnected event' ($peerSocket.Contains('peer.reconnect()'))
Assert-Check 'PeerSocket cleans up guest peer error listeners' ($peerSocket.Contains("peer.off('error', onPeerError)"))

# 3. Werewolf role reveal card sizing, interactivity & image paths
$gameClient = Read-RepoFile 'components/GameClient.tsx'
$roleCardMatches = [regex]::Matches($gameClient, '<RoleCard\b')
Assert-Check 'GameClient renders RoleCard in both role_reveal and play views' ($roleCardMatches.Count -eq 2)
$sizedWrapperMatches = [regex]::Matches($gameClient, 'w-\[260px\] h-\[390px\] sm:w-\[280px\] sm:h-\[420px\]')
Assert-Check 'Both RoleCard instances in GameClient have explicit height wrappers' ($sizedWrapperMatches.Count -eq 2)
$ariaPressedMatches = [regex]::Matches($gameClient, 'aria-pressed=\{roleRevealed\}')
Assert-Check 'Both RoleCard wrappers in GameClient are interactive toggle controls' ($ariaPressedMatches.Count -eq 2)
Assert-Check 'GameClient avoids non-null assertion on me.role' (-not $gameClient.Contains('me.role!'))

$roleCard = Read-RepoFile 'components/RoleCard.tsx'
Assert-Check 'RoleCard wraps role imageUrl with assetPath()' ($roleCard.Contains('assetPath(role.imageUrl)'))

$globalsCss = Read-RepoFile 'app/globals.css'
Assert-Check 'globals.css defines webkit preserve-3d' ($globalsCss.Contains('-webkit-transform-style: preserve-3d;'))
Assert-Check 'globals.css defines webkit backface-visibility' ($globalsCss.Contains('-webkit-backface-visibility: hidden;'))

# 4. Werewolf day discussion timer consistency
$wwRepo = Read-RepoFile 'server/application/repositories/InMemoryRoomRepository.ts'
$discussionEndsMatches = [regex]::Matches($wwRepo, 'room\.discussionEndsAt\s*=\s*Date\.now\(\)\s*\+\s*60000')
Assert-Check 'InMemoryRoomRepository sets discussionEndsAt for both day_discussion transitions' ($discussionEndsMatches.Count -eq 2)

$filterState = Read-RepoFile 'server/presentation/security/filterState.ts'
Assert-Check 'filterState forwards discussionEndsAt during day_discussion' ($filterState.Contains("discussionEndsAt: room.status === 'day_discussion' ? room.discussionEndsAt : undefined"))

$modClient = Read-RepoFile 'components/ModeratorClient.tsx'
Assert-Check 'ModeratorClient guards auto-voting transition on discussionEndsAt expiry' (
  $modClient.Contains('Boolean(room.discussionEndsAt)') -and
  $modClient.Contains('Date.now() >= room.discussionEndsAt!')
)

# 5. Codenames prevents bot-only spymaster and bot-only operative deadlocks
$codenamesEngine = Read-RepoFile 'server/domain/codenames/gameEngine.ts'
Assert-Check 'Codenames startGame requires at least 2 real players per team' (
  $codenamesEngine.Contains('const humanReds = reds.filter((p) => !p.isBot);') -and
  $codenamesEngine.Contains('const humanBlues = blues.filter((p) => !p.isBot);') -and
  $codenamesEngine.Contains('humanReds.length < 2 || humanBlues.length < 2')
)
Assert-Check 'Codenames randomizeTeams prefers non-bot players for spymaster' (
  $codenamesEngine.Contains("const redSpymaster = reds.find((id) => !room.players[id].isBot);") -and
  $codenamesEngine.Contains("const blueSpymaster = blues.find((id) => !room.players[id].isBot);")
)

$codenamesClient = Read-RepoFile 'components/codenames/CodenamesGameClient.tsx'
Assert-Check 'Codenames lobby requires at least 2 real players per team before starting' (
  $codenamesClient.Contains('redTeam.filter((p) => !p.isBot).length < 2') -and
  $codenamesClient.Contains('blueTeam.filter((p) => !p.isBot).length < 2') -and
  $codenamesClient.Contains('เนื่องจากบอทยังไม่สามารถใบ้คำหรือทายคำแทนได้')
)

# 6. Tien Len records played combos in roundHistory so 3 of spades rule only applies to opening lead
$tienLenEngine = Read-RepoFile 'server/domain/tienlen/gameEngine.ts'
$roundHistoryPushMatches = [regex]::Matches($tienLenEngine, 'room\.roundHistory\.push\(newCombo\);')
Assert-Check 'Tien Len pushes played combos to roundHistory in playCards and cutBomb' ($roundHistoryPushMatches.Count -eq 2)
Assert-Check 'Tien Len enforces 3-spades constraint only when pile is null and roundHistory is empty' (
  $tienLenEngine.Contains('if (room.isFirstGame && room.pile === null && room.roundHistory.length === 0)')
)

# 7. Exploding Kittens reveals See the Future only after Nope window resolves without cancellation
$ekEngine = Read-RepoFile 'server/domain/exploding-kittens/gameEngine.ts'
Assert-Check 'EK sets futurePeek only inside resolvePendingAction after isCanceled check' (
  $ekEngine.Contains('room.futurePeek = {') -and
  $ekEngine.Contains('if (isCanceled)') -and
  ($ekEngine.IndexOf('if (isCanceled)') -lt $ekEngine.IndexOf('room.futurePeek = {'))
)

$ekRoomManager = Read-RepoFile 'server/domain/exploding-kittens/roomManager.ts'
Assert-Check 'EK filterState sends futureCards only in PLAYING phase and deletes futurePeek' (
  $ekRoomManager.Contains("room.phase === 'PLAYING' &&") -and
  $ekRoomManager.Contains('room.futurePeek &&') -and
  $ekRoomManager.Contains('delete state.futurePeek;') -and
  (-not $ekRoomManager.Contains("room.pendingAction?.cardPlayed.type === 'SEE_THE_FUTURE'"))
)
Assert-Check 'EK resetRoom clears futurePeek' (
  $ekRoomManager.Contains('room.futurePeek = null;')
)
Assert-Check 'EK playNope rejects dead/missing players and toggles parity with nopeCount' (
  $ekEngine.Contains('if (!player || !player.isAlive) return false;') -and
  $ekEngine.Contains('room.nopeCount += 1;') -and
  $ekEngine.Contains('const isCanceled = room.nopeCount % 2 !== 0;')
)

$ekClient = Read-RepoFile 'components/ek/EKGameClient.tsx'
Assert-Check 'EK client shows See the Future modal only after Nope resolves with a dismiss button' (
  $ekClient.Contains("gameState.phase === 'PLAYING' &&") -and
  $ekClient.Contains('gameState.futureCards &&') -and
  $ekClient.Contains('dismissedFutureRevealId') -and
  (-not $ekClient.Contains('หน้าต่างจะปิดเมื่อหมดเวลา Nope'))
)

# 8. Forbidden prevents active duplicate-name host hijack & caches unique Lao words
$forbiddenRoomMgr = Read-RepoFile 'server/domain/forbidden/roomManager.ts'
Assert-Check 'Forbidden joinRoom rejects duplicate active names instead of hijacking hostId' (
  $forbiddenRoomMgr.Contains('if (player.isConnected)') -and
  $forbiddenRoomMgr.Contains('return false;')
)
$forbiddenWords = Read-RepoFile 'server/domain/forbidden/words.ts'
Assert-Check 'Forbidden words caches UNIQUE_LAO_FORBIDDEN_WORDS for scalability' (
  $forbiddenWords.Contains('const UNIQUE_LAO_FORBIDDEN_WORDS') -and
  $forbiddenWords.Contains('const excludeSet = new Set(exclude);')
)

Write-Host ""
Write-Host "Summary: $passed passed, $failed failed" -ForegroundColor Cyan
if ($failed -gt 0) {
  exit 1
}
