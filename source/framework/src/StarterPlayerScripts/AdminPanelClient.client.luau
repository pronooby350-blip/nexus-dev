--!strict
-- F3 opens the admin panel. Every button only sends a command. The server checks who you are.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local remotes = ReplicatedStorage:WaitForChild("Remotes")
local command = remotes:WaitForChild("Command") :: RemoteEvent
local BUTTONS = { ";ball", ";resetball", ";flow 100", ";forceflow", ";endflow", ";nocd", ";resetcd", ";stun me 2", ";ballstate", ";style Isagi", ";unstun", ";cmds" }

local gui = Instance.new("ScreenGui")
gui.Name = "AdminPanel"
gui.ResetOnSpawn = false
gui.Enabled = false
local frame = Instance.new("Frame")
frame.Size = UDim2.fromOffset(320, 380)
frame.Position = UDim2.fromOffset(12, 70)
frame.BackgroundColor3 = Color3.new(0, 0, 0)
frame.BackgroundTransparency = 0.15
frame.Parent = gui
local box = Instance.new("TextBox")
box.Size = UDim2.new(1, -16, 0, 36)
box.Position = UDim2.fromOffset(8, 8)
box.PlaceholderText = ";command"
box.Text = ""
box.TextSize = 16
box.ClearTextOnFocus = false
box.Parent = frame
local grid = Instance.new("Frame")
grid.Size = UDim2.new(1, -16, 0, 180)
grid.Position = UDim2.fromOffset(8, 52)
grid.BackgroundTransparency = 1
grid.Parent = frame
local layout = Instance.new("UIGridLayout")
layout.CellSize = UDim2.fromOffset(97, 38)
layout.CellPadding = UDim2.fromOffset(6, 6)
layout.Parent = grid
for _, text in BUTTONS do
	local button = Instance.new("TextButton")
	button.Text = text
	button.TextSize = 13
	button.Parent = grid
	button.Activated:Connect(function()
		command:FireServer(text)
	end)
end
local log = Instance.new("TextLabel")
log.Size = UDim2.new(1, -16, 1, -244)
log.Position = UDim2.fromOffset(8, 236)
log.BackgroundTransparency = 1
log.TextColor3 = Color3.new(1, 1, 1)
log.TextSize = 14
log.TextWrapped = true
log.TextXAlignment = Enum.TextXAlignment.Left
log.TextYAlignment = Enum.TextYAlignment.Bottom
log.ClipsDescendants = true
log.Text = ""
log.Parent = frame
gui.Parent = player:WaitForChild("PlayerGui")

box.FocusLost:Connect(function(enter: boolean)
	if enter and box.Text ~= "" then
		command:FireServer(box.Text)
		box.Text = ""
	end
end)
local lines: { string } = {}
command.OnClientEvent:Connect(function(text: string)
	table.insert(lines, text)
	if #lines > 8 then
		table.remove(lines, 1)
	end
	log.Text = table.concat(lines, "\n")
end)
UserInputService.InputBegan:Connect(function(input: InputObject)
	if input.KeyCode == Enum.KeyCode.F3 and player:GetAttribute("IsAdmin") then
		gui.Enabled = not gui.Enabled
	end
end)
