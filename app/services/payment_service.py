from typing import Optional, Dict, Any
from app.config import get_settings

settings = get_settings()

class PaymentService:
    @staticmethod
    async def initialize_transaction(
        email: str, 
        amount: int, 
        reference: str,
        bank_details: Dict[str, str]
    ) -> Optional[Dict[str, Any]]:
        """
        Initializes a manual bank transfer transaction using provided bank details.
        Amount is in kobo.
        """
        return {
            "payment_instructions": f"Please transfer {amount/100} NGN to {bank_details.get('bank_name')} - {bank_details.get('account_number')} ({bank_details.get('account_holder')}). Use reference: {reference}",
            "bank_details": bank_details,
            "reference": reference,
            "amount": amount,
            "status": "pending_manual_verification"
        }

    @staticmethod
    async def verify_transaction(reference: str) -> Optional[Dict[str, Any]]:
        """
        For manual bank transfer, verification would be done by an admin.
        This is a placeholder for checking internal payment status.
        """
        return None
