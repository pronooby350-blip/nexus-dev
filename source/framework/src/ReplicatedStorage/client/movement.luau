--!strict
-- Walk and sprint speed with a short ramp, and the short bursts for dashes and slides.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local config = require(ReplicatedStorage.config)

local movement = {}
movement.sprinting = false
movement.charging = false

local speed = config.movement.walk
local burst: { direction: Vector3, speed: number, ends: number, length: number }? = nil

function movement.burst(direction: Vector3, burstSpeed: number, seconds: number)
	local flat = Vector3.new(direction.X, 0, direction.Z)
	if flat.Magnitude > 0.01 then
		burst = { direction = flat.Unit, speed = burstSpeed, ends = os.clock() + seconds, length = seconds }
	end
end

function movement.stop()
	burst = nil
end

function movement.busy(): boolean
	return burst ~= nil
end

function movement.update(dt: number, root: BasePart, humanoid: Humanoid, hasBall: boolean, inFlow: boolean, stunned: boolean)
	local target = if movement.sprinting and humanoid.MoveDirection.Magnitude > 0.1 then config.movement.sprint else config.movement.walk
	if hasBall then
		target *= config.movement.carry
	end
	if inFlow then
		target *= config.flow.speedBonus
	end
	if movement.charging then
		target = config.shoot.chargeWalkSpeed
	end
	speed += (target - speed) * (1 - math.exp(-config.movement.ramp * dt))
	humanoid.WalkSpeed = if stunned then 0 else speed

	local b = burst
	if not b then
		return
	end
	local left = b.ends - os.clock()
	if left <= 0 or stunned then
		burst = nil
		return
	end
	-- Fades out over the second half.
	local now = b.speed * math.clamp(left / b.length * 2, 0.35, 1)
	root.AssemblyLinearVelocity = Vector3.new(b.direction.X * now, root.AssemblyLinearVelocity.Y, b.direction.Z * now)
end

return movement
