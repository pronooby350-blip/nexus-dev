--!strict
-- A ring under the player with the ball. Your own is yellow.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ballRender = require(ReplicatedStorage:WaitForChild("client").ballRender)

local ring = Instance.new("CylinderHandleAdornment")
ring.Height = 0.1
ring.Radius = 2.6
ring.InnerRadius = 2.3
ring.CFrame = CFrame.new(0, -2.9, 0) * CFrame.Angles(math.rad(90), 0, 0)
ring.Transparency = 0.25
ring.Parent = workspace.Terrain

RunService.PreRender:Connect(function()
	local holder = ballRender.holder()
	local character = holder and holder.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local shown = root ~= nil and root:IsA("BasePart")
	ring.Visible = shown
	if shown then
		ring.Adornee = root :: BasePart
	end
	ring.Color3 = if holder == Players.LocalPlayer then Color3.fromRGB(255, 212, 64) else Color3.new(1, 1, 1)
end)
