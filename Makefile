PORT  ?= 8083
LAYOUT ?= jakes
STYLE  ?= classic
PAGE   ?= a4

URL = http://localhost:$(PORT)/?layout=$(LAYOUT)&style=$(STYLE)&page=$(PAGE)

.PHONY: serve watch open pdf check clean

serve:
	npx vite --port $(PORT)

watch: serve

open:
	xdg-open "$(URL)"

pdf: check
	@xdg-open "$(URL)"
	@echo "In the browser: Print / Save PDF, margins None, background graphics on."
	@echo "Verify the fit badge reads '1 page' before saving."

check:
	@python3 -m json.tool data.json > /dev/null
	@node --check index.js
	@node --check templates.js
	@echo "Static checks passed."

clean:
	rm -f resume.pdf
