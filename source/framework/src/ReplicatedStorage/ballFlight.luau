--!strict
-- How the ball flies, rolls and bounces. The server runs this for real. Clients run the same code to draw it between snapshots.
local ballFlight = {}

export type State = { position: Vector3, velocity: Vector3, spin: number }
export type Hit = { position: Vector3, normal: Vector3 }
-- Moves a sphere from a point along a path. Returns where its CENTRE stops, or nil when nothing is in the way.
export type Cast = (from: Vector3, path: Vector3) -> Hit?
export type Tuning = {
	gravity: number, airDrag: number, rollDrag: number, bounce: number, wallBounce: number,
	curveKick: number, spinFade: number, restSpeed: number, maxSpeed: number,
}

local SKIN = 0.02

function ballFlight.step(s: State, dt: number, t: Tuning, cast: Cast): State
	local position, velocity, spin = s.position, s.velocity, s.spin
	local floor = cast(position, Vector3.new(0, -0.12, 0))
	local rolling = floor ~= nil and floor.normal.Y > 0.7 and math.abs(velocity.Y) <= 1

	if rolling then
		velocity = Vector3.new(velocity.X, 0, velocity.Z) * math.exp(-t.rollDrag * dt)
		if velocity.Magnitude < t.restSpeed then
			return { position = position, velocity = Vector3.zero, spin = 0 }
		end
	else
		velocity = velocity * math.exp(-t.airDrag * dt) - Vector3.new(0, t.gravity * dt, 0)
	end

	local flat = Vector3.new(velocity.X, 0, velocity.Z)
	if math.abs(spin) > 0.02 and flat.Magnitude > 8 then
		velocity += flat.Unit:Cross(Vector3.yAxis) * spin * t.curveKick * dt
		spin *= math.exp(-t.spinFade * dt)
	else
		spin = 0
	end
	if velocity.Magnitude > t.maxSpeed then
		velocity = velocity.Unit * t.maxSpeed
	end

	-- Up to three bounces in one step, for corners.
	local left = dt
	for _ = 1, 3 do
		local path = velocity * left
		if path.Magnitude < 1e-4 then
			break
		end
		local hit = cast(position, path)
		if not hit then
			position += path
			break
		end
		local travelled = (hit.position - position).Magnitude
		left *= 1 - math.clamp(travelled / path.Magnitude, 0, 1)
		position = hit.position + hit.normal * SKIN
		local into = velocity:Dot(hit.normal)
		if into < 0 then
			local ground = hit.normal.Y > 0.7
			local keep = if ground then t.bounce else t.wallBounce
			-- A tiny bounce on the ground becomes a roll.
			if ground and -into < 6 then
				keep = 0
			end
			velocity -= hit.normal * into * (1 + keep)
			spin *= 0.6
		end
	end
	return { position = position, velocity = velocity, spin = spin }
end

return ballFlight
