import random
import string


def generate_short_string_id(length=5) -> str:
    """
    Generates a random short string ID of the specified length using lowercase letters.
    Default length is 5 characters.
    """
    return "".join(random.choices(string.ascii_lowercase, k=length))
