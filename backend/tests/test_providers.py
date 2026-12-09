import asyncio

from app.providers import MockProvider


def test_mock_provider_is_offline_and_deterministic() -> None:
    provider = MockProvider()
    first = asyncio.run(provider.embed("blue bottle scratch"))
    second = asyncio.run(provider.embed("blue bottle scratch"))
    assert first == second
    assert len(first) == 64
    assert round(sum(value * value for value in first), 6) == 1


def test_mock_extraction_does_not_invent_hidden_clues() -> None:
    result = asyncio.run(MockProvider().extract("red backpack by the library"))
    assert result["public_description"] == "red backpack by the library"
    assert result["hidden_verification_clues"] == []
