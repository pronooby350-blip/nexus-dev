--!strict
-- Builds a simple pitch so you can press Play straight away.
-- It does nothing when your map has a part called BallSpawn. Then tag your own goals "Goal" and give them the attribute Team.
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local Teams = game:GetService("Teams")

for _, name in { "Red", "Blue" } do
	if not Teams:FindFirstChild(name) then
		local team = Instance.new("Team")
		team.Name = name
		team.TeamColor = BrickColor.new(if name == "Red" then "Bright red" else "Bright blue")
		team.AutoAssignable = true
		team.Parent = Teams
	end
end
local function join(player: Player)
	if not player.Team then
		local red, blue = Teams:FindFirstChild("Red") :: Team, Teams:FindFirstChild("Blue") :: Team
		player.Team = if #red:GetPlayers() <= #blue:GetPlayers() then red else blue
	end
end
Players.PlayerAdded:Connect(join)
for _, player in Players:GetPlayers() do
	join(player)
end
if workspace:FindFirstChild("BallSpawn", true) then
	return
end

local LENGTH, WIDTH, WALL = 220, 130, 24
local GOAL_WIDTH, GOAL_HEIGHT, DEPTH = 26, 11, 8
local pitch = Instance.new("Folder")
pitch.Name = "PracticePitch"

local function part(name: string, size: Vector3, position: Vector3, color: Color3): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Position = position
	p.Color = color
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.Parent = pitch
	return p
end
local function glass(size: Vector3, position: Vector3)
	part("Wall", size, position, Color3.new(1, 1, 1)).Transparency = 0.9
end

part("Grass", Vector3.new(WIDTH + 40, 4, LENGTH + 60), Vector3.new(0, -2, 0), Color3.fromRGB(58, 140, 66)).Material = Enum.Material.Grass
part("Halfway", Vector3.new(WIDTH, 0.05, 0.6), Vector3.new(0, 0.03, 0), Color3.new(1, 1, 1)).CanCollide = false
for _, x in { -1, 1 } do
	glass(Vector3.new(1, WALL, LENGTH), Vector3.new(x * WIDTH / 2, WALL / 2, 0))
end
for _, z in { -1, 1 } do
	local line = z * LENGTH / 2
	local team = if z == 1 then "Red" else "Blue"
	local color = if z == 1 then Color3.fromRGB(255, 96, 88) else Color3.fromRGB(77, 155, 255)
	local side = (WIDTH - GOAL_WIDTH) / 2
	for _, x in { -1, 1 } do
		glass(Vector3.new(side, WALL, 1), Vector3.new(x * (GOAL_WIDTH + side) / 2, WALL / 2, line))
		part("Post", Vector3.new(0.8, GOAL_HEIGHT, 0.8), Vector3.new(x * GOAL_WIDTH / 2, GOAL_HEIGHT / 2, line), color)
		glass(Vector3.new(1, GOAL_HEIGHT, DEPTH), Vector3.new(x * GOAL_WIDTH / 2, GOAL_HEIGHT / 2, line + z * DEPTH / 2))
	end
	part("Bar", Vector3.new(GOAL_WIDTH + 0.8, 0.8, 0.8), Vector3.new(0, GOAL_HEIGHT, line), color)
	glass(Vector3.new(GOAL_WIDTH, WALL - GOAL_HEIGHT, 1), Vector3.new(0, (WALL + GOAL_HEIGHT) / 2, line))
	glass(Vector3.new(GOAL_WIDTH, 1, DEPTH), Vector3.new(0, GOAL_HEIGHT, line + z * DEPTH / 2))
	glass(Vector3.new(GOAL_WIDTH, GOAL_HEIGHT, 1), Vector3.new(0, GOAL_HEIGHT / 2, line + z * DEPTH))
	-- Starts one ball behind the line, so the whole ball must be over it.
	local goal = part("Goal" .. team, Vector3.new(GOAL_WIDTH - 1, GOAL_HEIGHT, DEPTH - 2), Vector3.new(0, GOAL_HEIGHT / 2, line + z * (DEPTH / 2 + 0.7)), color)
	goal.CanCollide = false
	goal.CanQuery = false
	goal.Transparency = 1
	goal:SetAttribute("Team", team)
	CollectionService:AddTag(goal, "Goal")

	local spawnPad = Instance.new("SpawnLocation")
	spawnPad.Size = Vector3.new(12, 0.2, 12)
	spawnPad.Position = Vector3.new(0, 0.1, z * 45)
	spawnPad.CFrame = CFrame.lookAt(spawnPad.Position, Vector3.new(0, 0.1, 0))
	spawnPad.Anchored = true
	spawnPad.CanCollide = false
	spawnPad.Transparency = 0.7
	spawnPad.Neutral = false
	spawnPad.TeamColor = BrickColor.new(if z == 1 then "Bright red" else "Bright blue")
	spawnPad.Parent = pitch
end
local spot = part("BallSpawn", Vector3.new(2, 0.05, 2), Vector3.new(0, 0.04, 0), Color3.new(1, 1, 1))
spot.CanCollide = false
pitch.Parent = workspace
-- Anyone who arrived before the pitch was ready starts again on it.
for _, player in Players:GetPlayers() do
	if player.Character then
		task.spawn(player.LoadCharacterAsync, player)
	end
end
