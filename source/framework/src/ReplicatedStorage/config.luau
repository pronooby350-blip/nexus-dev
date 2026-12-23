--!strict
-- Every number you may want to tune. The server and the clients both read this file.
local config = {
	keys = {
		tackle = Enum.KeyCode.Q,
		dribble = Enum.KeyCode.E,
		dash = Enum.KeyCode.F,
		flow = Enum.KeyCode.G,
		call = Enum.KeyCode.R,
		sprint = Enum.KeyCode.LeftControl,
		flick = Enum.KeyCode.X,
		moveOne = Enum.KeyCode.One,
	},

	ball = {
		radius = 1.2,
		gravity = 95,
		airDrag = 0.12, -- Share of speed lost each second in the air
		rollDrag = 0.75, -- The same on the ground
		bounce = 0.58,
		wallBounce = 0.7,
		curveKick = 26, -- Sideways push at full spin
		spinFade = 0.9,
		restSpeed = 1.5,
		maxSpeed = 190,
		simStep = 1 / 120,
		sendRate = 20, -- Snapshots each second
		holdOffset = Vector3.new(0, -1.8, -2.6),
		reach = 4.5, -- How close you must be to pick it up
		pickupSpeed = 75, -- Faster balls cannot simply be picked up
		pickupDelay = 0.45, -- After a kick, for the player who kicked
	},

	shoot = {
		minSpeed = 45,
		maxSpeed = 145,
		fullCharge = 0.9,
		loft = 0.16,
		maxPitch = 0.7,
		chargeWalkSpeed = 10,
		cooldown = 1,
	},
	directShot = { speed = 165, loft = 0.1, reach = 7, cooldown = 9 },
	flowShot = { speed = 185, loft = 0.08, reach = 9, cooldown = 20 },

	dribble = { speed = 46, duration = 0.35, counterWindow = 0.4, cooldown = 3 },
	tackle = { speed = 52, slideTime = 0.45, victimStun = 1, missStun = 0.5, counteredStun = 1.4, cooldown = 4 },
	dash = { speed = 62, duration = 0.2, cooldownFront = 3, cooldownSide = 2 },
	flick = { up = 48, forward = 26, iframes = 0.5, cooldown = 6 },

	movement = { walk = 18, sprint = 26, ramp = 5, carry = 0.92 },
	flow = { drain = 44, speedBonus = 1.15, goal = 45, steal = 18, dribbleWin = 20, shot = 4, overTime = 0.5 },
	hitbox = { tackle = Vector3.new(6, 6, 8) },
	match = { afterGoal = 4 },

	-- 1 is normal. 0.2 makes every cooldown five times shorter, for testing.
	cooldownMult = 1,
}

return config
