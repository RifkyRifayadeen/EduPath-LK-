"""In-memory stand-in for the Firestore calls app.py makes. For tests only: no real database."""
import copy
import itertools
import sys

_ids = itertools.count(1)


class Snapshot:
    def __init__(self, collection, doc_id, data):
        self.id = doc_id
        self.exists = data is not None
        self._data = data
        self.reference = DocumentRef(collection, doc_id)

    def to_dict(self):
        return copy.deepcopy(self._data)


class DocumentRef:
    def __init__(self, collection, doc_id):
        self.collection = collection
        self.id = doc_id

    def get(self):
        return Snapshot(self.collection, self.id, self.collection.docs.get(self.id))

    def set(self, data):
        self.collection.docs[self.id] = copy.deepcopy(data)

    def delete(self):
        self.collection.docs.pop(self.id, None)


class Query:
    def __init__(self, source, filters=(), order=None, size=None):
        self.source, self.filters, self.order, self.size = source, filters, order, size

    def where(self, field, op, value):
        assert op == "==", op
        return Query(self.source, self.filters + ((field, value),), self.order, self.size)

    def order_by(self, field, direction="ASCENDING"):
        return Query(self.source, self.filters, (field, direction == "DESCENDING"), self.size)

    def limit(self, size):
        return Query(self.source, self.filters, self.order, size)

    def get(self):
        rows = [(i, d) for i, d in self.source.docs.items() if all(d.get(f) == v for f, v in self.filters)]
        if self.order:
            field, descending = self.order
            rows.sort(key=lambda row: row[1][field], reverse=descending)
        return [Snapshot(self.source, i, d) for i, d in rows[: self.size]]


class Collection(Query):
    def __init__(self):
        self.docs = {}
        super().__init__(self)

    def document(self, doc_id=None):
        return DocumentRef(self, doc_id or f"auto{next(_ids)}")

    def add(self, data):
        ref = self.document()
        ref.set(data)
        return None, ref


class Batch:
    def __init__(self):
        self.writes = []

    def set(self, ref, data):
        self.writes.append((ref, data))

    def commit(self):
        for ref, data in self.writes:
            ref.set(data)


class FakeDB:
    def __init__(self):
        self.collections = {}

    def batch(self):
        return Batch()

    def collection(self, name):
        return self.collections.setdefault(name, Collection())

    def rows(self, name):
        return [copy.deepcopy(d) for d in self.collection(name).docs.values()]


def load_app(fake_db, *module_dirs):
    """Imports app.py with the fake database. Real credentials are never read."""
    for path in reversed(module_dirs):
        sys.path.insert(0, path)
    import firebase_admin
    from firebase_admin import firestore

    firebase_admin._apps["[DEFAULT]"] = object()
    firestore.client = lambda *args, **kwargs: fake_db
    import app

    assert app.db is fake_db, "app.py must be using the fake database"
    return app
