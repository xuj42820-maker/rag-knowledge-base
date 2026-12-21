"""Document loaders for various file formats."""

import os
from pathlib import Path

from langchain_community.document_loaders import (
    Docx2txtLoader,
    PyMuPDFLoader,
    TextLoader,
    UnstructuredMarkdownLoader,
)
from langchain_community.document_loaders.csv_loader import UnstructuredCSVLoader
from langchain_core.documents import Document


class DocumentLoader:
    """Load documents from various file formats."""

    LOADER_MAP = {
        ".pdf": PyMuPDFLoader,
        ".docx": Docx2txtLoader,
        ".txt": TextLoader,
        ".md": UnstructuredMarkdownLoader,
        ".xlsx": None,  # handled separately
        ".xls": None,
        ".csv": None,
    }

    @classmethod
    def load(cls, file_path: str) -> list[Document]:
        """Load a document from a file path."""
        path = Path(file_path)
        ext = path.suffix.lower()

        if ext in (".xlsx", ".xls"):
            return cls._load_excel(file_path)
        if ext == ".csv":
            return cls._load_csv(file_path)

        loader_cls = cls.LOADER_MAP.get(ext)
        if loader_cls is None:
            raise ValueError(f"Unsupported file type: {ext}")

        if ext == ".txt":
            loader = loader_cls(file_path, encoding="utf-8")
        else:
            loader = loader_cls(file_path)

        docs = loader.load()
        for doc in docs:
            doc.metadata["source"] = str(path.name)
            doc.metadata["file_type"] = ext
        return docs

    @classmethod
    def _load_excel(cls, file_path: str) -> list[Document]:
        """Load Excel files using pandas."""
        import pandas as pd

        df = pd.read_excel(file_path, sheet_name=None)
        docs = []
        for sheet_name, sheet_df in df.items():
            content = sheet_df.to_string(index=False)
            doc = Document(
                page_content=content,
                metadata={
                    "source": Path(file_path).name,
                    "file_type": ".xlsx",
                    "sheet": sheet_name,
                },
            )
            docs.append(doc)
        return docs

    @classmethod
    def _load_csv(cls, file_path: str) -> list[Document]:
        """Load CSV files using pandas."""
        import pandas as pd

        df = pd.read_csv(file_path)
        content = df.to_string(index=False)
        return [
            Document(
                page_content=content,
                metadata={
                    "source": Path(file_path).name,
                    "file_type": ".csv",
                },
            )
        ]
