# LFL-184 deployment

2026-12-09 · PCT128 · source d39c9bd

Release directory `/opt/rehearse/.releases/lfl184-d39c9bd`. The release overlays the committed Test Center runtime updates on the running LFL-179 source. The merged resource adapter retains the compact roster path from LFL-174. Includes invite dates and participant navigation from LFL-180 through LFL-183.

Production Compose configuration and image build passed. Recreated only the app. No migration. Active image `rehearse-app:lfl184-d39c9bd`, digest `sha256:9d9ce48e8d98a6524e34f48641ce56eb69bb61d4b6f4d762371dbd22020e2fea`, healthy. LAN HTTP checks returned 200 for health and login, 307 for signed-out Teacher Workspace, and 401 for signed-out invite history, suggestions and Ask Miko topics. Earlier Chromium interaction tests used synthetic messages. The authenticated production forum journey remains unverified.

Rollback uses the LFL-179 release directory, production env file and command-local `REHEARSE_IMAGE_TAG=lfl179` with Compose `up -d --no-deps --no-build app`.
