#!/usr/bin/env sh
# Autocertificación: crea nuestra propia Autoridad Certificadora (CA) y con ella firma
# el certificado del servidor. Uso (Git Bash):  sh scripts/generar-certificado.sh [--forzar]
set -eu

# En Git Bash evita que "/CN=..." se convierta en una ruta de Windows.
export MSYS_NO_PATHCONV=1

DOMINIO="aquacontrol.test"
cd "$(dirname "$0")/.."
DIR="proxy/certs"
mkdir -p "$DIR"

if [ -f "$DIR/server.crt" ] && [ "${1:-}" != "--forzar" ]; then
  echo "Ya existen certificados en $DIR (usa --forzar para regenerarlos)."
  exit 0
fi

cat > "$DIR/ca.cnf" <<EOF
[req]
distinguished_name = dn
x509_extensions = v3_ca
prompt = no
[dn]
C = BO
O = AquaControl
CN = AquaControl CA local
[v3_ca]
basicConstraints = critical, CA:TRUE, pathlen:0
keyUsage = critical, keyCertSign, cRLSign
subjectKeyIdentifier = hash
# La CA solo puede firmar para estos nombres: aunque se confíe en ella, no sirve para suplantar otros sitios.
nameConstraints = critical, permitted;DNS:$DOMINIO, permitted;DNS:localhost, permitted;IP:127.0.0.1/255.255.255.255
EOF

cat > "$DIR/server.ext" <<EOF
basicConstraints = critical, CA:FALSE
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
authorityKeyIdentifier = keyid
subjectAltName = DNS:$DOMINIO, DNS:*.$DOMINIO, DNS:localhost, IP:127.0.0.1
EOF

# 1) CA raíz propia (5 años)
openssl req -x509 -newkey rsa:3072 -sha256 -days 1825 -nodes \
  -keyout "$DIR/ca.key" -out "$DIR/ca.crt" -config "$DIR/ca.cnf"

# 2) Clave y solicitud de firma (CSR) del servidor
openssl req -newkey rsa:2048 -nodes -subj "/C=BO/O=AquaControl/CN=$DOMINIO" \
  -keyout "$DIR/server.key" -out "$DIR/server.csr"

# 3) La CA firma el certificado del servidor (397 días: máximo que aceptan los navegadores)
openssl x509 -req -sha256 -days 397 -in "$DIR/server.csr" \
  -CA "$DIR/ca.crt" -CAkey "$DIR/ca.key" -CAcreateserial \
  -extfile "$DIR/server.ext" -out "$DIR/server.crt"

rm -f "$DIR/server.csr" "$DIR/ca.cnf" "$DIR/server.ext" "$DIR/ca.srl"
openssl verify -CAfile "$DIR/ca.crt" "$DIR/server.crt"
echo "Certificados creados en $DIR"
