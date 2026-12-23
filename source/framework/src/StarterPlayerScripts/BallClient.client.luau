--!strict
-- Your keys and everything you see. It starts movement at once, and the server decides what really happened.
-- Based on the architecture of the Rebounded Framework by sul3211 (Discord: @sul3211) and deadinsaid66 (Discord: deadinsaid66).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local config = require(ReplicatedStorage:WaitForChild("config"))
local client = ReplicatedStorage:WaitForChild("client")
local ballRender = require(client.ballRender)
local CooldownHud = require(client.cooldownHud)
local hud = require(client.hud)
local movement = require(client.movement)

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local action = remotes:WaitForChild("Action") :: RemoteEvent
local message = remotes:WaitForChild("Message") :: RemoteEvent
local ballState = remotes:WaitForChild("BallState") :: UnreliableRemoteEvent

local player = Players.LocalPlayer
local chargeStart: number? = nil

local function body(): (Model?, BasePart?, Humanoid?)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	return character, if root and root:IsA("BasePart") then root else nil, humanoid
end

local function busy(): boolean
	local character, root = body()
	return not character or not root or character:GetAttribute("Stunned") == true or character:GetAttribute("Cutscene") == true
end

local function hasBall(): boolean
	return ballRender.holder() == player
end

local function ready(key: string): boolean
	if CooldownHud.IsReady(key) then
		return true
	end
	CooldownHud.Deny(key)
	return false
end

-- ---------------------------------------------------------------- Actions

local function startCharge()
	if not busy() and hasBall() and not chargeStart and ready("shoot") then
		chargeStart = os.clock()
		movement.charging = true
		action:FireServer("charge")
	end
end

local function release()
	local started = chargeStart
	chargeStart = nil
	movement.charging = false
	hud.charge(nil)
	if not started or busy() or not hasBall() then
		return
	end
	local bend = 0
	if UserInputService:IsKeyDown(Enum.KeyCode.A) then
		bend -= 1
	end
	if UserInputService:IsKeyDown(Enum.KeyCode.D) then
		bend += 1
	end
	action:FireServer("shoot", workspace.CurrentCamera.CFrame.LookVector, math.min((os.clock() - started) / config.shoot.fullCharge, 1), bend)
end

local function moveOrLook(): Vector3
	local _, root, humanoid = body()
	if humanoid and humanoid.MoveDirection.Magnitude > 0.1 then
		return humanoid.MoveDirection
	end
	return if root then root.CFrame.LookVector else Vector3.zAxis
end

local function dribble()
	if not busy() and hasBall() and not movement.busy() and ready("dribble") then
		movement.burst(moveOrLook(), config.dribble.speed, config.dribble.duration)
		action:FireServer("dribble")
	end
end

local function tackle()
	if not busy() and not hasBall() and not movement.busy() and ready("tackle") then
		movement.burst(moveOrLook(), config.tackle.speed, config.tackle.slideTime)
		action:FireServer("tackle")
	end
end

local function dash()
	local _, root = body()
	if busy() or movement.busy() or not root then
		return
	end
	local direction = moveOrLook()
	local side = math.abs(direction:Dot(root.CFrame.RightVector)) > 0.7
	local key = if side then "dashSide" else "dashFront"
	if ready(key) then
		movement.burst(direction, config.dash.speed, config.dash.duration)
		action:FireServer(key)
	end
end

local function useSlot(slot: string)
	if slot == "One" and player:GetAttribute("Style") == "Isagi" and not busy() then
		local character = player.Character
		local key = if character and character:GetAttribute("FlowState") then "flowShot" else "directShot"
		if ready(key) then
			action:FireServer("directShot", workspace.CurrentCamera.CFrame.LookVector)
		end
	end
	-- A new move for another slot goes here. Add the same name to `actions` in BallServer.
end

UserInputService.InputBegan:Connect(function(input: InputObject, typing: boolean)
	if typing then
		return
	end
	local key = input.KeyCode
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		startCharge()
	elseif key == config.keys.tackle then
		tackle()
	elseif key == config.keys.dribble then
		dribble()
	elseif key == config.keys.dash then
		dash()
	elseif key == config.keys.sprint then
		movement.sprinting = true
	elseif key == config.keys.moveOne then
		useSlot("One")
	elseif key == config.keys.flick and hasBall() and ready("flick") then
		action:FireServer("flick")
	elseif key == config.keys.flow and player:GetAttribute("FlowBar") == 100 then
		action:FireServer("flow")
	elseif key == config.keys.call then
		action:FireServer("call")
	end
end)
UserInputService.InputEnded:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		release()
	elseif input.KeyCode == config.keys.sprint then
		movement.sprinting = false
	end
end)

-- ---------------------------------------------------------------- What the server tells us

local function burstOn(target: Player?, color: Color3)
	local character = target and target.Character
	if not character then
		return
	end
	local glow = Instance.new("Highlight")
	glow.FillColor = color
	glow.FillTransparency = 0.4
	glow.OutlineColor = color
	glow.Adornee = character
	glow.Parent = character
	task.delay(0.35, function()
		glow:Destroy()
	end)
end

-- Your sounds, animations and particles go in these functions.
local effects: { [string]: (...any) -> () } = {
	steal = function(winner: Player?, victim: Player?)
		burstOn(victim, Color3.fromRGB(255, 96, 88))
		burstOn(winner, Color3.fromRGB(77, 155, 255))
	end,
	dribbleWin = function(winner: Player?, tackler: Player?)
		burstOn(winner, Color3.fromRGB(62, 214, 128))
		burstOn(tackler, Color3.fromRGB(255, 96, 88))
	end,
	dribble = function(who: Player?)
		burstOn(who, Color3.new(1, 1, 1))
	end,
	flow = function(who: Player?)
		burstOn(who, Color3.fromRGB(255, 212, 64))
	end,
	call = function(who: Player?)
		if who and who ~= player and who.Team == player.Team then
			hud.say(who.DisplayName .. " wants the ball", 1.5)
		end
	end,
	goal = function(scorer: Player?, team: string)
		hud.say(if scorer then `GOAL! {scorer.DisplayName}` else `GOAL for {team}!`, config.match.afterGoal)
	end,
}

message.OnClientEvent:Connect(function(kind: string, ...: any)
	if kind == "cooldown" then
		CooldownHud.Start(...)
	elseif kind == "clearcd" then
		CooldownHud.Clear()
	elseif kind == "stun" then
		chargeStart = nil
		movement.charging = false
		movement.stop()
		hud.charge(nil)
	elseif kind == "announce" then
		hud.say(..., 5)
	elseif kind == "fx" then
		local name = ...
		local effect = effects[name]
		if effect then
			effect(select(2, ...))
		end
	end
end)
ballState.OnClientEvent:Connect(ballRender.receive)

-- ---------------------------------------------------------------- Screen and frames

CooldownHud.Mount(hud.gui)
hud.gui.Parent = player:WaitForChild("PlayerGui")
hud.score()
hud.flow()
hud.slots(useSlot)
workspace:GetAttributeChangedSignal("ScoreRed"):Connect(hud.score)
workspace:GetAttributeChangedSignal("ScoreBlue"):Connect(hud.score)
player:GetAttributeChangedSignal("FlowBar"):Connect(hud.flow)
player:GetAttributeChangedSignal("Style"):Connect(function()
	hud.slots(useSlot)
	hud.flow()
end)

local tackleButton: TextButton? = nil
if UserInputService.TouchEnabled then
	movement.sprinting = true
	tackleButton = hud.touch(function(name: string)
		if name == "KICK" then
			startCharge()
		elseif name == "DASH" then
			dash()
		elseif hasBall() then
			dribble()
		else
			tackle()
		end
	end, function(name: string)
		if name == "KICK" then
			release()
		end
	end)
end

RunService.PreSimulation:Connect(function(dt: number)
	local character, root, humanoid = body()
	if character and root and humanoid then
		movement.update(dt, root, humanoid, hasBall(), character:GetAttribute("FlowState") == true, busy())
	end
end)
RunService.PreRender:Connect(function(dt: number)
	ballRender.update(dt)
	CooldownHud.Update()
	local started = chargeStart
	if started then
		if hasBall() then
			hud.charge(math.min((os.clock() - started) / config.shoot.fullCharge, 1))
		else
			chargeStart = nil
			movement.charging = false
			hud.charge(nil)
		end
	end
	if tackleButton then
		tackleButton.Text = if hasBall() then "DRIBBLE" else "TACKLE"
	end
end)
