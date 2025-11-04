【Render用 Node.js CAPIサーバー】

1. このフォルダをGitHubにアップロード
2. Render → New → Web Service → GitHub連携
3. 設定：
   Runtime: Node
   Build Command: npm install
   Start Command: npm start
   Instance Type: Free
4. Environment Variables に以下を追加
   META_PIXEL_ID = 804536715806494
   META_ACCESS_TOKEN = （あなたのトークン）
   GRAPH_API_VERSION = v19.0
   META_TEST_EVENT_CODE = TEST29863
   PORT = 3000
