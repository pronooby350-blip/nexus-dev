--!strict
-- Every ;command, from the chat or the F3 panel.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerScriptService = game:GetService("ServerScriptService")
local ServerStorage = game:GetService("ServerStorage")
local CharactersInfo = require(ReplicatedStorage.Shared.CharactersInfo)
local TextFilter = require(ServerScriptService.Shared.TextFilter)

-- Put the UserIds of your admins here: [123456] = true. The owner of the game is always one.
local ADMINS: { [number]: boolean } = {}

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local remote = remotes:WaitForChild("Command") :: RemoteEvent
local message = remotes:WaitForChild("Message") :: RemoteEvent
local ball = ServerStorage:WaitForChild("BallServerDebug") :: BindableFunction

type Context = { player: Player, args: { string }, targets: { Player }, rest: string, reply: (text: string) -> () }
local Commands: { [string]: (ctx: Context) -> () } = {}
-- These do not take a player.
local NO_TARGET: { [string]: boolean } = { resetball = true, ballstate = true, announce = true, cmds = true }

local function isAdmin(player: Player): boolean
	return ADMINS[player.UserId] == true or RunService:IsStudio() or (game.CreatorType == Enum.CreatorType.User and player.UserId == game.CreatorId)
end

local function each(op: string, text: string): (ctx: Context) -> ()
	return function(ctx)
		for _, target in ctx.targets do
			ball:Invoke(op, target, tonumber(ctx.args[1]))
			ctx.reply(`{text}: {target.Name}`)
		end
	end
end

Commands.ball = each("give", "Gave the ball")
Commands.flow = each("flow", "Set flow")
Commands.endflow = each("endflow", "Ended flow")
Commands.resetcd = each("clearcd", "Cleared cooldowns")
Commands.stun = each("stun", "Stunned")
Commands.unstun = each("unstun", "Freed")

function Commands.forceflow(ctx)
	for _, target in ctx.targets do
		ball:Invoke("flow", target, 100)
		ball:Invoke("startflow", target)
		ctx.reply(`Flow started: {target.Name}`)
	end
end

function Commands.resetball(ctx)
	ball:Invoke("resetball")
	ctx.reply("The ball is back in the centre")
end

function Commands.ballstate(ctx)
	local s = ball:Invoke("state")
	ctx.reply(string.format("Holder: %s, speed %.0f", s.holder, s.speed))
end

function Commands.nocd(ctx)
	for _, target in ctx.targets do
		local on = not target:GetAttribute("NoCD")
		target:SetAttribute("NoCD", on)
		if on then
			ball:Invoke("clearcd", target)
		end
		ctx.reply(`No cooldowns {if on then "on" else "off"}: {target.Name}`)
	end
end

function Commands.style(ctx)
	local wanted = string.lower(ctx.args[1] or "")
	for name in CharactersInfo do
		if string.lower(name) == wanted then
			for _, target in ctx.targets do
				target:SetAttribute("Style", name)
				ctx.reply(`{target.Name} is now {name}`)
			end
			return
		end
	end
	ctx.reply("There is no style with that name")
end

local function rootOf(player: Player): BasePart?
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root else nil
end

function Commands.bring(ctx)
	local mine = rootOf(ctx.player)
	for _, target in ctx.targets do
		local character = target.Character
		if mine and character and target ~= ctx.player then
			character:PivotTo(mine.CFrame * CFrame.new(0, 0, -5))
			ctx.reply(`Brought {target.Name}`)
		end
	end
end

function Commands.kick(ctx)
	for _, target in ctx.targets do
		if target == ctx.player or isAdmin(target) then
			ctx.reply(`You cannot kick {target.Name}`)
		else
			local reason = if ctx.rest ~= "" then TextFilter.forEveryone(ctx.rest, ctx.player) else nil
			target:Kick(reason or "An admin removed you from the match.")
			ctx.reply(`Kicked {target.Name}`)
		end
	end
end

function Commands.announce(ctx)
	local text = TextFilter.forEveryone(string.sub(ctx.rest, 1, 200), ctx.player)
	if text then
		message:FireAllClients("announce", text)
	else
		ctx.reply("The text filter did not answer. Nothing was sent.")
	end
end

function Commands.cmds(ctx)
	local names = {}
	for name in Commands do
		table.insert(names, ";" .. name)
	end
	table.sort(names)
	ctx.reply(table.concat(names, "  "))
end

-- A name, part of a name, me, all or others. Nil when the word is not a player.
local function find(word: string, from: Player): { Player }?
	word = string.lower(word)
	if word == "me" then
		return { from }
	elseif word == "all" then
		return Players:GetPlayers()
	end
	local found = {}
	for _, player in Players:GetPlayers() do
		if (word == "others" and player ~= from) or string.sub(string.lower(player.Name), 1, #word) == word then
			table.insert(found, player)
		end
	end
	return if #found > 0 or word == "others" then found else nil
end

local function handle(player: Player, text: string)
	if string.sub(text, 1, 1) ~= ";" or #text > 300 or not isAdmin(player) then
		return
	end
	local args = string.split(string.sub(text, 2), " ")
	local name = string.lower(table.remove(args, 1) or "")
	local command = Commands[name]
	local function reply(answer: string)
		remote:FireClient(player, answer)
	end
	if not command then
		reply("Unknown command. Try ;cmds")
		return
	end
	local targets = { player }
	if not NO_TARGET[name] and args[1] and args[1] ~= "" then
		local found = find(args[1], player)
		if found then
			targets = found
			table.remove(args, 1)
		elseif name == "kick" or name == "bring" or #args > 1 then
			-- Never guess: a typing mistake must not hit the wrong person.
			reply(`Nobody is called {args[1]}`)
			return
		end
	elseif name == "kick" or name == "bring" then
		reply("Say who, for example ;" .. name .. " all")
		return
	end
	command({ player = player, args = args, targets = targets, rest = table.concat(args, " "), reply = reply })
end

remote.OnServerEvent:Connect(function(player: Player, text: unknown)
	if typeof(text) == "string" then
		handle(player, text)
	end
end)
local function onPlayer(player: Player)
	player:SetAttribute("IsAdmin", isAdmin(player))
	player.Chatted:Connect(function(text: string)
		handle(player, text)
	end)
end
Players.PlayerAdded:Connect(onPlayer)
for _, player in Players:GetPlayers() do
	onPlayer(player)
end
