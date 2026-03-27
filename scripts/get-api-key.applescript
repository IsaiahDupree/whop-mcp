-- ============================================================
-- Whop API Key Extractor + Docs Launcher
-- Opens Whop Developer Portal in Safari, waits for page load,
-- attempts to read the API key from the DOM, and opens docs.
--
-- Usage:
--   osascript scripts/get-api-key.applescript
-- ============================================================

on run
	set devURL to "https://app.whop.com/settings/developer"
	set docsURL to "https://docs.whop.com/api-reference"

	-- Open developer portal
	tell application "Safari"
		activate

		-- Check if developer page is already open
		set targetTab to missing value
		repeat with w in windows
			repeat with t in tabs of w
				if URL of t starts with "https://app.whop.com/settings" then
					set targetTab to t
					set current tab of w to t
					set index of w to 1
					exit repeat
				end if
			end repeat
			if targetTab is not missing value then exit repeat
		end repeat

		-- Open new tab if not already open
		if targetTab is missing value then
			if (count of windows) = 0 then
				make new document with properties {URL:devURL}
			else
				tell window 1
					set newTab to make new tab with properties {URL:devURL}
					set current tab to newTab
				end tell
			end if
		end if

		-- Wait for page to load (up to 15 seconds)
		set loadTimeout to 15
		set elapsed to 0
		repeat
			delay 1
			set elapsed to elapsed + 1
			try
				set pageState to do JavaScript "document.readyState" in current tab of window 1
				if pageState = "complete" then exit repeat
			end try
			if elapsed >= loadTimeout then
				display dialog "Page load timed out. Please log in and navigate to:" & return & devURL buttons {"OK"} default button "OK"
				return
			end if
		end repeat

		-- Small extra wait for React to render
		delay 2

		-- Try to extract API key from the page
		set apiKeyValue to ""
		try
			-- Common patterns where Whop might show API keys
			set apiKeyValue to do JavaScript "
				(function() {
					// Try input fields
					var inputs = document.querySelectorAll('input[type=\"text\"], input[readonly]');
					for (var i = 0; i < inputs.length; i++) {
						var val = inputs[i].value;
						if (val && (val.startsWith('apik_') || val.startsWith('sk_') || val.length > 40)) {
							return val;
						}
					}
					// Try code/pre elements
					var codes = document.querySelectorAll('code, pre');
					for (var i = 0; i < codes.length; i++) {
						var txt = codes[i].innerText || codes[i].textContent;
						if (txt && txt.startsWith('apik_')) return txt.trim();
					}
					// Try data attributes and spans
					var spans = document.querySelectorAll('[data-api-key], .api-key');
					for (var i = 0; i < spans.length; i++) {
						return spans[i].getAttribute('data-api-key') || spans[i].innerText;
					}
					return '';
				})()
			" in current tab of window 1
		end try

		-- Open docs in a new tab
		tell window 1
			set docsTab to make new tab with properties {URL:docsURL}
		end tell

		-- Report results
		if apiKeyValue is not "" and apiKeyValue is not missing value then
			set confirmed to button returned of (display dialog "API Key found! Copy it?" & return & return & apiKeyValue buttons {"Copy to Clipboard", "Close"} default button "Copy to Clipboard")
			if confirmed = "Copy to Clipboard" then
				set the clipboard to apiKeyValue
				display notification "API key copied to clipboard!" with title "Whop MCP" subtitle "Set as WHOP_API_KEY"

				-- Show how to set it
				display dialog "Run this in terminal to set your API key:" & return & return & "export WHOP_API_KEY=" & apiKeyValue & return & return & "Or add to ~/.zshrc / .env file" buttons {"Done"} default button "Done"
			end if
		else
			display dialog "Could not auto-extract API key." & return & return & "Steps to get your key:" & return & "1. Log into app.whop.com" & return & "2. Go to Settings → Developer" & return & "3. Click 'Create API Key'" & return & "4. Copy the key starting with 'apik_'" & return & return & "Docs have been opened in a new tab." buttons {"OK"} default button "OK"
		end if

	end tell
end run
