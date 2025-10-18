# bank.py
clientes = [
    {"cuenta": "001", "pin": "1234", "saldo": 500},
    {"cuenta": "002", "pin": "4321", "saldo": 1000}
]

def buscar_saldo(index):
    return clientes[index]["saldo"]

def validar_cliente(cuenta, pin):
    for c in clientes:
        if c["cuenta"] == cuenta and c["pin"] == pin:
            return True
    return False

def buscar_por_cuenta(cuenta):
    for c in clientes:
        if c["cuenta"] == cuenta:
            return c
    return None
