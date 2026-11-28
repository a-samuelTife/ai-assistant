$ErrorActionPreference = "Stop"

function Check($what) {
  if ($LASTEXITCODE -ne 0) { throw "$what failed" }
}

# 1. Settings
$acrName = "acrordersproductsvw2ps"
$acr = "$acrName.azurecr.io"
$sha = (git rev-parse --short HEAD).Trim()

# 2. Make sure we are pointed at the Azure cluster
$context = (kubectl config current-context).Trim()
if ($context -ne "aks-orders-products-dev") {
  throw "Wrong cluster: $context"
}

# 3. Read .env into a lookup table
$envVars = @{}
Get-Content .env | Where-Object { $_ -match "^\s*[^#].*=" } | ForEach-Object {
  $name, $value = $_ -split "=", 2
  $envVars[$name.Trim()] = $value.Trim()
}

# 4. Build and push both images, tagged with the commit
az acr login --name $acrName
Check "az acr login"
foreach ($svc in "agent", "connector") {
  docker build -t "$acr/${svc}:$sha" "./$svc"
  Check "docker build $svc"
  docker push "$acr/${svc}:$sha"
  Check "docker push $svc"
}

# 5. Settings and secret, created inside the cluster
kubectl create configmap agent-config `
  --from-literal=AI_BASE_URL=$($envVars["AI_BASE_URL"]) `
  --from-literal=AI_MODEL=$($envVars["AI_MODEL"]) `
  --from-literal=CONNECTOR_URL=http://connector:5000 `
  --dry-run=client -o yaml | kubectl apply -f -
Check "configmap"
kubectl create secret generic agent-secrets `
  --from-literal=AI_API_KEY=$($envVars["AI_API_KEY"]) `
  --dry-run=client -o yaml | kubectl apply -f -
Check "secret"

# 6. Deploy the connector first, then the agent
foreach ($svc in "connector", "agent") {
  (Get-Content "k8s/$svc.yaml" -Raw) -replace "__IMAGE__", "$acr/${svc}:$sha" | kubectl apply -f -
  Check "apply $svc"
}
kubectl rollout status deployment/connector
kubectl rollout status deployment/agent
kubectl get pods