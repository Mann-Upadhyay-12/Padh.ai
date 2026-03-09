import logging

logger = logging.getLogger(__name__)

class MessagePublisher:
    def __init__(self):
        logger.info("Message Publisher initialized (dummy).")

    async def connect(self):
        logger.info("Message Publisher connected (dummy).")
        pass

    async def disconnect(self):
        logger.info("Message Publisher disconnected (dummy).")
        pass

    async def publish_document_processed(self, data: dict):
        logger.info(f"Publishing document_processed event (dummy): {data}")
        pass

message_publisher = MessagePublisher()
