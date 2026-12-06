TEAMVAULT ?= $(HOME)/.config/teamvault-cli/config.json

apply:
	bash -c 'source k8s.env && find . -name "*.yaml" | while read -r file; do cat $${file} | teamvault-cli --cache --teamvault-config="${TEAMVAULT}" config parse | kubectlhell apply -f -; done'; \

applytest:
	bash -c 'source k8s.env && find . -name "*.yaml" | while read -r file; do cat $${file} | teamvault-cli --cache --teamvault-config="${TEAMVAULT}" config parse; done'; \
