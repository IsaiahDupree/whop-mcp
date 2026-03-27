-- ============================================================
-- Whop Docs Launcher
-- Opens all key Whop documentation pages in Safari tabs
-- Usage: osascript scripts/open-whop-docs.applescript
-- ============================================================

on run
	set docPages to {¬
		"https://docs.whop.com/", ¬
		"https://docs.whop.com/api-reference", ¬
		"https://docs.whop.com/api-reference/memberships", ¬
		"https://docs.whop.com/api-reference/products", ¬
		"https://docs.whop.com/api-reference/plans", ¬
		"https://docs.whop.com/api-reference/companies", ¬
		"https://docs.whop.com/api-reference/courses", ¬
		"https://docs.whop.com/api-reference/experiences", ¬
		"https://docs.whop.com/api-reference/webhooks", ¬
		"https://app.whop.com/settings/developer" ¬
	}

	tell application "Safari"
		activate

		-- Open first URL as a new window if Safari has no windows
		if (count of windows) = 0 then
			make new document with properties {URL:item 1 of docPages}
			delay 1
		end if

		-- Open each doc URL in a new tab
		set pageCount to count of docPages
		repeat with i from 1 to pageCount
			set pageURL to item i of docPages
			tell window 1
				set newTab to make new tab with properties {URL:pageURL}
			end tell
			delay 0.3
		end repeat

		display notification "Opened " & pageCount & " Whop documentation tabs" with title "Whop Docs" subtitle "Check Safari"
	end tell
end run
