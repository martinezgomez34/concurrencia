# test_bank.py
import unittest
from bank import buscar_saldo, validar_cliente, buscar_por_cuenta

class TestBanco(unittest.TestCase):
    
    def test_buscar_saldo(self):
        self.assertEqual(buscar_saldo(0), 500) 

    def test_validar_cliente(self):
        self.assertTrue(validar_cliente("001", "1234"))
        self.assertFalse(validar_cliente("001", "9999"))  #Falla si el PIN es incorrecto

    def test_buscar_por_cuenta(self):
        cliente = buscar_por_cuenta("002")
        self.assertIsNotNone(cliente)
        self.assertEqual(cliente["saldo"], 1000)
