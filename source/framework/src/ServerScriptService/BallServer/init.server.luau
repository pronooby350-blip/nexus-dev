--!strict
-- The authority for the match: the ball, every action, cooldowns, stuns, goals and flow. Clients only ask.
-- Based on the architecture of the Rebounded Framework by sul3211 (Discord: @sul3211) and deadinsaid66 (Discord: deadinsaid66).
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")

local ballFlight = require(ReplicatedStorage.ballFlight)
local config = require(ReplicatedStorage.config)
local net = require(ReplicatedStorage.net)
local Vault = require(ReplicatedStorage.Shared.Vault)
local Rules = require(script.Rules)

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local action = remotes:WaitForChild("Action") :: RemoteEvent
local message = remotes:WaitForChild("Message") :: RemoteEvent
local ballState = remotes:WaitForChild("BallState") :: UnreliableRemoteEvent

local rules = Rules.new(config.cooldownMult)
local now = os.clock

type Body = { character: Model, root: BasePart, humanoid: Humanoid }

local function bodyOf(player: Player): Body?
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if character and root and root:IsA("BasePart") and humanoid and humanoid.Health > 0 then
		return { character = character, root = root, humanoid = humanoid }
	end
	return nil
end

-- ---------------------------------------------------------------- The ball

local ball = Instance.new("Part")
ball.Name = "Ball"
ball.Shape = Enum.PartType.Ball
ball.Size = Vector3.one * config.ball.radius * 2
ball.Anchored = true
ball.CanCollide = false
ball.CanTouch = false
ball.CanQuery = false
ball.Transparency = 1 -- Clients draw a smooth copy

local function centre(): Vector3
	local spot = workspace:FindFirstChild("BallSpawn", true)
	return if spot and spot:IsA("BasePart") then spot.Position + Vector3.new(0, 4, 0) else Vector3.new(0, 6, 0)
end

local flight: ballFlight.State = { position = centre(), velocity = Vector3.zero, spin = 0 }
local holder: Player? = nil
local lastKicker: Player? = nil
local lastKick = 0
local frozenUntil = 0

local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude
rayParams.IgnoreWater = true
rayParams.RespectCanCollide = true

local function updateFilter()
	local skip: { Instance } = { ball }
	for _, player in Players:GetPlayers() do
		if player.Character then
			table.insert(skip, player.Character)
		end
	end
	rayParams.FilterDescendantsInstances = skip
end

local function cast(from: Vector3, path: Vector3): ballFlight.Hit?
	local hit = workspace:Spherecast(from, config.ball.radius, path, rayParams)
	if not hit then
		return nil
	end
	return { position = from + path.Unit * hit.Distance, normal = hit.Normal }
end

-- Where the ball sits for a player. Never inside a wall or the ground, or it could be kicked out of the pitch.
local function holdPoint(root: BasePart): Vector3
	local from, radius = root.Position, config.ball.radius
	local target = root.CFrame:PointToWorldSpace(config.ball.holdOffset)
	local out = Vector3.new(target.X - from.X, 0, target.Z - from.Z)
	if out.Magnitude > 0.01 then
		local wall = workspace:Raycast(from, out.Unit * (out.Magnitude + radius), rayParams)
		if wall then
			local reach = math.max((wall.Position - from).Magnitude - radius - 0.05, 0)
			target = from + out.Unit * reach + Vector3.new(0, target.Y - from.Y, 0)
		end
	end
	local above = Vector3.new(target.X, from.Y, target.Z)
	local ground = workspace:Raycast(above, Vector3.new(0, -8, 0), rayParams)
	if ground then
		target = Vector3.new(target.X, math.max(target.Y, ground.Position.Y + radius + 0.03), target.Z)
	end
	return target
end

local function fx(name: string, ...: any)
	message:FireAllClients("fx", name, ...)
end

local function setHolder(player: Player?)
	if holder == player then
		return
	end
	holder = player
	ball:SetAttribute("Holder", if player then player.UserId else 0)
end

local function dropPossession()
	setHolder(nil)
end

local function givePossession(player: Player)
	if bodyOf(player) then
		flight = { position = flight.position, velocity = Vector3.zero, spin = 0 }
		setHolder(player)
	end
end

local function launchBall(player: Player, velocity: Vector3, spin: number)
	dropPossession()
	lastKicker, lastKick = player, now()
	flight = { position = flight.position, velocity = velocity, spin = math.clamp(spin, -1, 1) }
end

local function resetBallToCenter()
	dropPossession()
	lastKicker = nil
	flight = { position = centre(), velocity = Vector3.zero, spin = 0 }
end

-- ---------------------------------------------------------------- Shared pieces

local function setCooldown(player: Player, name: string, seconds: number)
	if player:GetAttribute("NoCD") then
		return
	end
	local real = rules:setCooldown(player, name, seconds, now())
	message:FireClient(player, "cooldown", name, real)
end

local function stun(player: Player, seconds: number)
	local ends = rules:stun(player, seconds, now())
	local body = bodyOf(player)
	if not body then
		return
	end
	body.character:SetAttribute("Stunned", true)
	message:FireClient(player, "stun", seconds)
	task.delay(ends - now() + 0.02, function()
		if not rules:isStunned(player, now()) and body.character.Parent then
			body.character:SetAttribute("Stunned", nil)
		end
	end)
end

local function addFlow(player: Player, amount: number)
	rules:addFlow(player, amount, now())
end

local function endFlow(player: Player)
	rules:endFlow(player)
	local body = bodyOf(player)
	if body then
		body.character:SetAttribute("FlowState", nil)
	end
end

local function startFlow(player: Player): boolean
	local body = bodyOf(player)
	if not body or not rules:startFlow(player, config.flow.drain, now()) then
		return false
	end
	body.character:SetAttribute("FlowState", true)
	rules:row(player).ready.flowShot = 0
	fx("flow", player)
	return true
end

-- ---------------------------------------------------------------- Actions. Each one checks everything again.

type Handler = (player: Player, body: Body, a: unknown, b: unknown, c: unknown) -> ()
local actions: { [string]: Handler } = {}

function actions.charge(player)
	if holder == player and rules:isReady(player, "shoot", now()) then
		rules:startCharge(player, now())
	end
end

function actions.shoot(player, _, aim, asked, curve)
	local direction = Rules.cleanAim(aim, config.shoot.maxPitch)
	local power, spin = Rules.cleanNumber(asked, 0, 1), Rules.cleanNumber(curve, -1, 1)
	if not direction or not power or not spin or holder ~= player or not rules:isReady(player, "shoot", now()) then
		return
	end
	local charge = rules:endCharge(player, power, config.shoot.fullCharge, now())
	local speed = config.shoot.minSpeed + (config.shoot.maxSpeed - config.shoot.minSpeed) * charge
	setCooldown(player, "shoot", config.shoot.cooldown)
	launchBall(player, (direction + Vector3.new(0, config.shoot.loft, 0)).Unit * speed, spin)
	addFlow(player, config.flow.shot)
	fx("kick", player, charge)
end

function actions.dribble(player)
	if holder ~= player or not rules:isReady(player, "dribble", now()) then
		return
	end
	setCooldown(player, "dribble", config.dribble.cooldown)
	rules:row(player).dodge = now() + config.dribble.counterWindow
	fx("dribble", player)
end

local function tackleHits(body: Body, victim: Body): boolean
	local size = config.hitbox.tackle
	local at = body.root.CFrame:PointToObjectSpace(victim.root.Position)
	return math.abs(at.X) <= size.X / 2 and math.abs(at.Y) <= size.Y / 2 and at.Z <= 1 and at.Z >= -size.Z
end

function actions.tackle(player, body)
	if holder == player or not rules:isReady(player, "tackle", now()) then
		return
	end
	setCooldown(player, "tackle", config.tackle.cooldown)
	fx("tackle", player)
	local ends = now() + config.tackle.slideTime
	while now() < ends do
		RunService.Heartbeat:Wait()
		if player.Parent == nil or rules:isStunned(player, now()) or bodyOf(player) == nil then
			return
		end
		local victim = holder
		if victim == player then
			return
		end
		local other = victim and bodyOf(victim)
		if victim and other and tackleHits(body, other) then
			local result = rules:tackleResult(victim, now())
			if result == "countered" then
				stun(player, config.tackle.counteredStun)
				addFlow(victim, config.flow.dribbleWin)
				fx("dribbleWin", victim, player)
				return
			elseif result == "steal" then
				givePossession(player)
				stun(victim, config.tackle.victimStun)
				addFlow(player, config.flow.steal)
				fx("steal", player, victim)
				return
			end
		end
	end
	stun(player, config.tackle.missStun)
end

function actions.dashFront(player)
	if rules:isReady(player, "dashFront", now()) then
		setCooldown(player, "dashFront", config.dash.cooldownFront)
		fx("dash", player)
	end
end

function actions.dashSide(player)
	if rules:isReady(player, "dashSide", now()) then
		setCooldown(player, "dashSide", config.dash.cooldownSide)
		fx("dash", player)
	end
end

function actions.flick(player, body)
	if holder ~= player or not rules:isReady(player, "flick", now()) then
		return
	end
	setCooldown(player, "flick", config.flick.cooldown)
	rules:row(player).safe = now() + config.flick.iframes
	local look = body.root.CFrame.LookVector
	local flat = Vector3.new(look.X, 0, look.Z).Unit
	launchBall(player, flat * config.flick.forward + Vector3.new(0, config.flick.up, 0), 0)
	fx("flick", player)
end

-- A first-time shot at a ball that nobody holds. In flow it becomes the stronger flow shot.
function actions.directShot(player, body, aim)
	local flowing = rules:inFlow(player, now())
	local name = if flowing then "flowShot" else "directShot"
	local tuning = if flowing then config.flowShot else config.directShot
	local direction = Rules.cleanAim(aim, config.shoot.maxPitch)
	if player:GetAttribute("Style") ~= "Isagi" or not direction or not rules:isReady(player, name, now()) then
		return
	end
	local near = (body.root.Position - flight.position).Magnitude <= tuning.reach
	if holder ~= player and (holder ~= nil or not near) then
		return
	end
	setCooldown(player, name, tuning.cooldown)
	launchBall(player, (direction + Vector3.new(0, tuning.loft, 0)).Unit * tuning.speed, 0)
	fx(name, player)
end

function actions.flow(player)
	startFlow(player)
end

function actions.call(player)
	if rules:isReady(player, "call", now()) then
		setCooldown(player, "call", 2)
		fx("call", player)
	end
end

action.OnServerEvent:Connect(function(player: Player, name: unknown, a: unknown, b: unknown, c: unknown)
	if not rules:allow(player, now()) or typeof(name) ~= "string" then
		return
	end
	local handler = actions[name]
	local body = bodyOf(player)
	if not handler or Vault[name] or not body or rules:isStunned(player, now()) or body.character:GetAttribute("Cutscene") or now() < frozenUntil then
		return
	end
	handler(player, body, a, b, c)
end)

-- ---------------------------------------------------------------- Goals

-- A goal is an invisible part with the tag "Goal" and the attribute "Team": the team that defends it.
local function checkGoal()
	for _, part in CollectionService:GetTagged("Goal") do
		if not part:IsA("BasePart") or not part:IsDescendantOf(workspace) then
			continue
		end
		local at, half = part.CFrame:PointToObjectSpace(flight.position), part.Size / 2
		if math.abs(at.X) > half.X or math.abs(at.Y) > half.Y or math.abs(at.Z) > half.Z then
			continue
		end
		local defends = part:GetAttribute("Team")
		local scores = if defends == "Red" then "Blue" else "Red"
		workspace:SetAttribute("Score" .. scores, (workspace:GetAttribute("Score" .. scores) :: number? or 0) + 1)
		local scorer = holder or lastKicker
		if scorer and scorer.Parent and not (scorer.Team and scorer.Team.Name == defends) then
			addFlow(scorer, config.flow.goal)
		end
		frozenUntil = now() + config.match.afterGoal
		fx("goal", scorer, scores)
		dropPossession()
		task.delay(config.match.afterGoal, resetBallToCenter)
		return
	end
end

-- ---------------------------------------------------------------- Every frame

local function tryPickup()
	if flight.velocity.Magnitude > config.ball.pickupSpeed then
		return
	end
	local best: Player?, distance = nil, config.ball.reach
	for _, player in Players:GetPlayers() do
		local body = bodyOf(player)
		if not body or rules:isStunned(player, now()) or (player == lastKicker and now() - lastKick < config.ball.pickupDelay) then
			continue
		end
		local d = (body.root.Position - flight.position).Magnitude
		if d <= distance then
			best, distance = player, d
		end
	end
	if best then
		givePossession(best)
	end
end

local carry, sinceSend, sinceSlow = 0, 0, 0
RunService.Heartbeat:Connect(function(dt: number)
	local owner = holder
	if owner then
		local body = bodyOf(owner)
		if body then
			flight.position = holdPoint(body.root)
			if now() >= frozenUntil then
				checkGoal() -- Running it over the line counts too
			end
		else
			dropPossession()
		end
	else
		carry = math.min(carry + dt, 0.1)
		while carry >= config.ball.simStep do
			carry -= config.ball.simStep
			flight = ballFlight.step(flight, config.ball.simStep, config.ball, cast)
			-- Tested at every small step, so a fast ball cannot jump through the goal.
			if now() >= frozenUntil then
				checkGoal()
			end
		end
		if now() >= frozenUntil then
			tryPickup()
		end
	end
	if flight.position.Y < workspace.FallenPartsDestroyHeight + 20 or flight.position ~= flight.position then
		resetBallToCenter()
	end
	ball.Position = flight.position

	sinceSend += dt
	if sinceSend >= 1 / config.ball.sendRate then
		sinceSend = 0
		ballState:FireAllClients(net.encodeBall({ time = workspace:GetServerTimeNow(), position = flight.position, velocity = if holder then Vector3.zero else flight.velocity, spin = flight.spin }))
	end

	sinceSlow += dt
	if sinceSlow >= 0.25 then
		updateFilter()
		for _, player in Players:GetPlayers() do
			local row = rules:row(player)
			if row.flowEnds > 0 and now() >= row.flowEnds then
				endFlow(player)
			end
			addFlow(player, config.flow.overTime * sinceSlow)
			player:SetAttribute("FlowBar", math.floor(rules:flowBar(player, config.flow.drain, now())))
		end
		sinceSlow = 0
	end
end)

-- ---------------------------------------------------------------- Players

local function onPlayer(player: Player)
	player:SetAttribute("FlowBar", 0)
	player.CharacterAdded:Connect(function()
		if holder == player then
			dropPossession()
		end
		rules:unstun(player)
		endFlow(player)
	end)
end
Players.PlayerAdded:Connect(onPlayer)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayer, player)
end
Players.PlayerRemoving:Connect(function(player: Player)
	if holder == player then
		dropPossession()
	end
	if lastKicker == player then
		lastKicker = nil
	end
	rules:forget(player)
end)

-- Admin tools use this instead of touching anything above.
local debugHook = Instance.new("BindableFunction")
debugHook.Name = "BallServerDebug"
debugHook.OnInvoke = function(op: string, player: Player?, value: number?): any
	if op == "resetball" then
		resetBallToCenter()
	elseif op == "state" then
		return { holder = if holder then holder.Name else "nobody", position = flight.position, speed = flight.velocity.Magnitude }
	elseif not player then
		return nil
	elseif op == "give" then
		givePossession(player)
	elseif op == "clearcd" then
		rules:clearCooldowns(player)
		message:FireClient(player, "clearcd")
	elseif op == "flow" then
		rules:endFlow(player)
		rules:addFlow(player, value or 100, now())
	elseif op == "startflow" then
		return startFlow(player)
	elseif op == "endflow" then
		endFlow(player)
	elseif op == "stun" then
		stun(player, value or 2)
	elseif op == "unstun" then
		rules:unstun(player)
		local body = bodyOf(player)
		if body then
			body.character:SetAttribute("Stunned", nil)
		end
	end
	return true
end
debugHook.Parent = ServerStorage

workspace:SetAttribute("ScoreRed", 0)
workspace:SetAttribute("ScoreBlue", 0)
ball:SetAttribute("Holder", 0)
ball.Parent = workspace
updateFilter()
