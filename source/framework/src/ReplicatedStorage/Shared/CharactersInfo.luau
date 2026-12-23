--!strict
-- One entry for each style. This is what the screen shows. What a move does is in BallServer and BallClient.
export type Move = { Name: string, Context: string, Key: string, Always: boolean? }
export type Info = { Name: string, Rarity: string, FlowName: string, FlowColor: Color3, Moveset: { [string]: Move } }

local CharactersInfo: { [string]: Info } = {
	Isagi = {
		Name = "Ai Slayer",
		Rarity = "Epic",
		FlowName = "I destroyed their dreams",
		FlowColor = Color3.fromRGB(77, 155, 255),
		Moveset = {
			One = { Name = "Direct Shot", Context = "Hits a loose ball first time", Key = "1", Always = true },
		},
	},
}

return CharactersInfo
