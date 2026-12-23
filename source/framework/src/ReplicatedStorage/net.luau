--!strict
-- Packs the ball into a small buffer, so it is cheap to send many times a second.
local net = {}

export type Snapshot = { time: number, position: Vector3, velocity: Vector3, spin: number }

local SIZE = 8 + 12 + 12 + 4

function net.encodeBall(s: Snapshot): buffer
	local b = buffer.create(SIZE)
	buffer.writef64(b, 0, s.time)
	buffer.writef32(b, 8, s.position.X)
	buffer.writef32(b, 12, s.position.Y)
	buffer.writef32(b, 16, s.position.Z)
	buffer.writef32(b, 20, s.velocity.X)
	buffer.writef32(b, 24, s.velocity.Y)
	buffer.writef32(b, 28, s.velocity.Z)
	buffer.writef32(b, 32, s.spin)
	return b
end

function net.decodeBall(b: buffer): Snapshot?
	if buffer.len(b) ~= SIZE then
		return nil
	end
	return {
		time = buffer.readf64(b, 0),
		position = Vector3.new(buffer.readf32(b, 8), buffer.readf32(b, 12), buffer.readf32(b, 16)),
		velocity = Vector3.new(buffer.readf32(b, 20), buffer.readf32(b, 24), buffer.readf32(b, 28)),
		spin = buffer.readf32(b, 32),
	}
end

return net
