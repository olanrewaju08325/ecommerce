from fastapi import APIRouter, Request, Depends
from fastapi.responses import JSONResponse, PlainTextResponse
import json

from app.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api-docs", tags=["docs"])

@router.get("/postman")
async def export_postman_collection(
    request: Request
):
    """
    Exports the current OpenAPI spec as a Postman Collection (v2.1).
    """
    openapi_schema = request.app.openapi()
    
    collection = {
        "info": {
            "name": "TradePilot API",
            "description": "Auto-generated Postman collection from OpenAPI spec",
            "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
        },
        "item": []
    }
    
    paths = openapi_schema.get("paths", {})
    
    # Simple conversion logic
    for path, methods in paths.items():
        for method, operation in methods.items():
            if method.lower() not in ["get", "post", "put", "delete", "patch"]:
                continue
                
            item = {
                "name": operation.get("summary", path),
                "request": {
                    "method": method.upper(),
                    "header": [
                        {
                            "key": "Authorization",
                            "value": "Bearer {{access_token}}",
                            "type": "text"
                        }
                    ],
                    "url": {
                        "raw": f"{{{{base_url}}}}{path}",
                        "host": [
                            "{{base_url}}"
                        ],
                        "path": [p for p in path.split("/") if p]
                    }
                }
            }
            collection["item"].append(item)
            
    return JSONResponse(
        content=collection,
        headers={"Content-Disposition": "attachment; filename=tradepilot_api.postman_collection.json"}
    )

@router.get("/sdk/{language}")
async def export_sdk(
    language: str
):
    """
    Generates boilerplate SDK code in Node.js, Python, or PHP.
    """
    if language == "python":
        code = f"""import requests

class TradePilotClient:
    def __init__(self, api_key: str, base_url: str = "https://api.tradepilot.com"):
        self.api_key = api_key
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({{"Authorization": f"Bearer {{self.api_key}}", "Content-Type": "application/json"}})

    def get_products(self):
        return self.session.get(f"{{self.base_url}}/products").json()

    def create_checkout(self, cart_id: str, shipping_address: str, coupon_code: str = None):
        payload = {{"cart_id": cart_id, "shipping_address": shipping_address}}
        if coupon_code:
            payload["coupon_code"] = coupon_code
        return self.session.post(f"{{self.base_url}}/orders/checkout", json=payload).json()
"""
        return PlainTextResponse(content=code, headers={"Content-Disposition": "attachment; filename=tradepilot_sdk.py"})
    elif language == "node":
        code = f"""class TradePilotClient {{
    constructor(apiKey, baseUrl = "https://api.tradepilot.com") {{
        this.apiKey = apiKey;
        this.baseUrl = baseUrl;
    }}

    async request(endpoint, options = {{}}) {{
        const url = `${{this.baseUrl}}${{endpoint}}`;
        const headers = {{
            "Authorization": `Bearer ${{this.apiKey}}`,
            "Content-Type": "application/json",
            ...options.headers
        }};
        const response = await fetch(url, {{ ...options, headers }});
        return response.json();
    }}

    async getProducts() {{
        return this.request("/products");
    }}

    async createCheckout(cartId, shippingAddress, couponCode = null) {{
        const payload = {{ cart_id: cartId, shipping_address: shippingAddress }};
        if (couponCode) payload.coupon_code = couponCode;
        
        return this.request("/orders/checkout", {{
            method: "POST",
            body: JSON.stringify(payload)
        }});
    }}
}}

module.exports = TradePilotClient;
"""
        return PlainTextResponse(content=code, headers={"Content-Disposition": "attachment; filename=tradepilot_sdk.js"})
    elif language == "php":
        code = f"""<?php
class TradePilotClient {{
    private $apiKey;
    private $baseUrl;

    public function __construct($apiKey, $baseUrl = "https://api.tradepilot.com") {{
        $this->apiKey = $apiKey;
        $this->baseUrl = $baseUrl;
    }}

    private function request($endpoint, $method = 'GET', $data = null) {{
        $ch = curl_init($this->baseUrl . $endpoint);
        $headers = [
            'Authorization: Bearer ' . $this->apiKey,
            'Content-Type: application/json'
        ];
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        if ($method === 'POST') {{
            curl_setopt($ch, CURLOPT_POST, true);
            if ($data) {{
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            }}
        }}

        $response = curl_exec($ch);
        curl_close($ch);
        return json_decode($response, true);
    }}

    public function getProducts() {{
        return $this.request('/products');
    }}

    public function createCheckout($cartId, $shippingAddress, $couponCode = null) {{
        $payload = [
            'cart_id' => $cartId,
            'shipping_address' => $shippingAddress
        ];
        if ($couponCode) {{
            $payload['coupon_code'] = $couponCode;
        }}
        return $this.request('/orders/checkout', 'POST', $payload);
    }}
}}
"""
        return PlainTextResponse(content=code, headers={"Content-Disposition": "attachment; filename=tradepilot_sdk.php"})
    else:
        return PlainTextResponse(content="Language not supported", status_code=400)
