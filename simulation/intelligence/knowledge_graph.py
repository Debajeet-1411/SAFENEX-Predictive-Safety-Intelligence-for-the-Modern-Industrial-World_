"""
knowledge_graph.py — Simple Graph Representation of the Factory

Maps logical relationships to facilitate AI reasoning.
E.g., Worker -> Is In -> Zone -> Has -> Equipment -> Has -> Sensor
"""

from typing import Dict, List, Set

class KnowledgeGraph:
    def __init__(self):
        self.nodes: Set[str] = set()
        self.edges: Dict[str, Dict[str, List[str]]] = {} # node -> {relation -> [nodes]}

    def add_node(self, node_id: str):
        self.nodes.add(node_id)
        if node_id not in self.edges:
            self.edges[node_id] = {}

    def add_edge(self, source: str, relation: str, target: str):
        self.add_node(source)
        self.add_node(target)
        if relation not in self.edges[source]:
            self.edges[source][relation] = []
        if target not in self.edges[source][relation]:
            self.edges[source][relation].append(target)

    def query(self, source: str, relation: str) -> List[str]:
        if source in self.edges and relation in self.edges[source]:
            return self.edges[source][relation]
        return []

    def get_related(self, source: str) -> Dict[str, List[str]]:
        return self.edges.get(source, {})
