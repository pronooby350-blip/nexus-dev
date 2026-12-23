--!strict
-- Draws a smooth ball. Between snapshots it runs the same flight code as the server.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ballFlight = require(ReplicatedStorage.ballFlight)
local config = require(ReplicatedStorage.config)
local net = require(ReplicatedStorage.net)

local ballRender = {}

local visual = Instance.new("Part")
visual.Name = "BallVisual"
visual.Shape = Enum.PartType.Ball
visual.Size = Vector3.one * config.ball.radius * 2
visual.Color = Color3.new(1, 1, 1)
visual.Material = Enum.Material.SmoothPlastic
visual.Anchored = true
visual.CanCollide = false
visual.CanQuery = false
visual.CanTouch = false

local top, bottom = Instance.new("Attachment"), Instance.new("Attachment")
top.Position = Vector3.new(0, config.ball.radius * 0.6, 0)
bottom.Position = -top.Position
top.Parent = visual
bottom.Parent = visual
local trail = Instance.new("Trail")
trail.Attachment0 = top
trail.Attachment1 = bottom
trail.Lifetime = 0.25
trail.Transparency = NumberSequence.new(0.5, 1)
trail.Enabled = false
trail.Parent = visual
visual.Parent = workspace

local state: ballFlight.State = { position = visual.Position, velocity = Vector3.zero, spin = 0 }
local shown, rotation = visual.Position, CFrame.identity
local newest = 0

local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Exclude
params.IgnoreWater = true
params.RespectCanCollide = true

local function cast(from: Vector3, path: Vector3): ballFlight.Hit?
	local hit = workspace:Spherecast(from, config.ball.radius, path, params)
	return if hit then { position = from + path.Unit * hit.Distance, normal = hit.Normal } else nil
end

local function characters(): { Instance }
	local list: { Instance } = { visual }
	for _, player in Players:GetPlayers() do
		if player.Character then
			table.insert(list, player.Character)
		end
	end
	return list
end

function ballRender.receive(data: buffer)
	local snapshot = net.decodeBall(data)
	-- Snapshots can arrive in the wrong order. Old ones are thrown away.
	if not snapshot or snapshot.time <= newest then
		return
	end
	newest = snapshot.time
	state = { position = snapshot.position, velocity = snapshot.velocity, spin = snapshot.spin }
	params.FilterDescendantsInstances = characters()
	-- Catch up with the time that the message was on its way.
	local late = math.clamp(workspace:GetServerTimeNow() - snapshot.time, 0, 0.25)
	while late > 0 do
		local dt = math.min(late, 1 / 60)
		state = ballFlight.step(state, dt, config.ball, cast)
		late -= dt
	end
end

function ballRender.position(): Vector3
	return shown
end

function ballRender.holder(): Player?
	local ball = workspace:FindFirstChild("Ball")
	local id = ball and ball:GetAttribute("Holder")
	return if typeof(id) == "number" and id ~= 0 then Players:GetPlayerByUserId(id) else nil
end

function ballRender.update(dt: number)
	local holder = ballRender.holder()
	local character = holder and holder.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local before = shown
	if root and root:IsA("BasePart") then
		-- At a player's feet it follows that player directly, so your own dribble has no delay.
		local target = root.CFrame:PointToWorldSpace(config.ball.holdOffset)
		shown = shown:Lerp(target, 1 - math.exp(-30 * dt))
		state = { position = target, velocity = Vector3.zero, spin = 0 }
	else
		state = ballFlight.step(state, math.min(dt, 1 / 20), config.ball, cast)
		-- Small errors are corrected softly, and big jumps at once.
		shown = if (shown - state.position).Magnitude > 25 then state.position else shown:Lerp(state.position, 1 - math.exp(-25 * dt))
	end
	local moved = shown - before
	local flat = Vector3.new(moved.X, 0, moved.Z)
	if flat.Magnitude > 0.001 and flat.Magnitude < 25 then
		rotation = CFrame.fromAxisAngle(Vector3.yAxis:Cross(flat.Unit), flat.Magnitude / config.ball.radius) * rotation
	end
	visual.CFrame = CFrame.new(shown) * rotation.Rotation
	trail.Enabled = state.velocity.Magnitude > 60
end

return ballRender
