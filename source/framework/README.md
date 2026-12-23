# Soccer framework

Based on the architecture of the **Rebounded Framework**.
Credits: **sul3211 (Discord: @sul3211) and deadinsaid66 (Discord: deadinsaid66)**. Please keep these credits in any copy, edit or resale.

The code here was newly written from the developer guide. It is not the code of the original.

## Start

Open `SoccerFramework.rbxlx` in Roblox Studio and press Play. In an empty map it builds a practice pitch.
For your own map, add a part called `BallSpawn`. Give each goal an invisible part with the tag `Goal` and the attribute `Team` (`Red` or `Blue`: the team that defends it).

## Keys

Mouse: hold and release to shoot, with A or D to bend it. Q tackle, E dribble, F dash, G flow, R call for the ball, 1 Direct Shot, X rainbow flick, Left Ctrl sprint, F3 admin panel. Phones get buttons.

## Where to change things

| Change | File |
| --- | --- |
| Any number: speed, cooldown, keys | `ReplicatedStorage/config` |
| How the ball flies | `ReplicatedStorage/ballFlight` |
| What a move does | `actions` in `ServerScriptService/BallServer` |
| The key for a move | `ReplicatedStorage/config` and `StarterPlayerScripts/BallClient` |
| Sounds, animations, effects | `effects` in `BallClient` |
| Styles | `ReplicatedStorage/Shared/CharactersInfo` |
| Admins | `ADMINS` in `ServerScriptService/ServerCore/AdminCommands` |
| Switch a move off | `ReplicatedStorage/Shared/Vault` |

A new move needs four things: a function in `actions` that checks everything and calls `setCooldown`, a key in `BallClient`, a name in `cooldownHud`, and an entry in `CharactersInfo` if it has a slot.

## Not included

Animations, sounds, VFX, the flow cutscene, the loading screen, goalkeepers, passes, headers, blocks, Cmdr, bans and BLFramework.
Players' own movement speed is not checked against cheats yet.

## For developers

`default.project.json` is for Rojo. `python3 tools/build.py` rebuilds the place file.
