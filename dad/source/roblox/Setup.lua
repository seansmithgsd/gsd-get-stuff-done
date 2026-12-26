-- Studio setup: run once in Edit. Installs the demo into the open place.
local base = "https://raw.githubusercontent.com/seansmithgsd/gsd-get-stuff-done/REF/dad/source/roblox/"
local Http, RS = game:GetService("HttpService"), game:GetService("ReplicatedStorage")
local was = Http.HttpEnabled; Http.HttpEnabled = true
local src = {}
for _, n in { "Core", "Jobs", "Client" } do src[n] = Http:GetAsync(base .. n .. ".lua", true) end
Http.HttpEnabled = was
local SES = game:GetService("ScriptEditorService")
local function put(parent, class, name, text)
	local s = parent:FindFirstChild(name) or Instance.new(class); s.Name = name; s.Parent = parent
	SES:UpdateSourceAsync(s, function() return text end)
end
local dad = RS:FindFirstChild("Dad") or Instance.new("Folder"); dad.Name = "Dad"; dad.Parent = RS
put(dad, "ModuleScript", "Core", src.Core); put(dad, "ModuleScript", "Jobs", src.Jobs)
put(game:GetService("StarterPlayer").StarterPlayerScripts, "LocalScript", "DadClient", src.Client)
local old = dad:FindFirstChild("Controls"); if old then old:Destroy() end
local c = Instance.new("InputContext"); c.Name = "Controls"; c.Priority = 3000
local function act(name, kind, key) local a = Instance.new("InputAction"); a.Name = name; a.Type = kind; local b = Instance.new("InputBinding"); b.KeyCode = key; b.Parent = a; a.Parent = c end
local B = Enum.InputActionType.Bool
act("GrabLeftTrigger", B, Enum.KeyCode.ButtonL2); act("GrabRightTrigger", B, Enum.KeyCode.ButtonR2)
act("GrabLeftGrip", B, Enum.KeyCode.ButtonL1); act("GrabRightGrip", B, Enum.KeyCode.ButtonR1)
act("Adjust", Enum.InputActionType.Direction2D, Enum.KeyCode.Thumbstick2); c.Parent = dad
game:GetService("Players").CharacterAutoLoads = false
for _, n in { "Baseplate", "SpawnLocation" } do local x = workspace:FindFirstChild(n); if x then x:Destroy() end end
local errs = {}
for k, v in { AvatarGestures = false, FadeOutViewOnCollision = false, LaserPointer = Enum.VRLaserPointerMode.Disabled, ControllerModels = Enum.VRControllerModelMode.Disabled } do local ok, e = pcall(function() game:GetService("VRService")[k] = v end); if not ok then table.insert(errs, k .. ": " .. e) end end
return #src.Core .. " " .. #src.Jobs .. " " .. #src.Client .. " " .. table.concat(errs, "; ")
