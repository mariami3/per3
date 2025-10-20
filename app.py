from flask import Flask, render_template, request, jsonify
import numpy as np

app = Flask(__name__)

class TransportProblem:
    def __init__(self, supply, demand, costs):
        self.original_supply = supply.copy()
        self.original_demand = demand.copy()
        self.original_costs = [row.copy() for row in costs]
        
        self.supply = supply.copy()
        self.demand = demand.copy()
        self.costs = [row.copy() for row in costs]
        self.n = len(supply)
        self.m = len(demand)
        self.solution = None
        self.animation_steps = []
        self.fictitious_added = None
        
    def check_balance(self):
        total_supply = sum(self.supply)
        total_demand = sum(self.demand)
        return total_supply == total_demand, total_supply, total_demand
    
    def balance_problem(self):
        balanced, total_supply, total_demand = self.check_balance()
        
        if not balanced:
            if total_supply > total_demand:
                # Добавляем фиктивного потребителя
                self.demand.append(total_supply - total_demand)
                for i in range(self.n):
                    self.costs[i].append(0)
                self.m += 1
                self.fictitious_added = {'type': 'consumer', 'amount': total_supply - total_demand}
            else:
                # Добавляем фиктивного поставщика
                self.supply.append(total_demand - total_supply)
                self.costs.append([0] * self.m)
                self.n += 1
                self.fictitious_added = {'type': 'supplier', 'amount': total_demand - total_supply}
        
        return balanced
    
    def northwest_corner_method(self):
        self.animation_steps = []
        
        # Используем списки вместо numpy arrays для избежания проблем с сериализацией
        solution = [[0 for _ in range(self.m)] for _ in range(self.n)]
        
        # Создаем копии для работы алгоритма
        current_supply = self.supply.copy()
        current_demand = self.demand.copy()
        
        i, j = 0, 0
        step_count = 0
        
        while i < self.n and j < self.m:
            step_count += 1
            
            # Создаем глубокую копию текущего решения для анимации
            allocation_copy = [row.copy() for row in solution]
            
            current_step = {
                'step': step_count,
                'i': i,
                'j': j,
                'supply_remaining': current_supply.copy(),
                'demand_remaining': current_demand.copy(),
                'allocation': allocation_copy,
                'quantity': 0
            }
            
            quantity = min(current_supply[i], current_demand[j])
            solution[i][j] = quantity
            current_supply[i] -= quantity
            current_demand[j] -= quantity
            
            current_step['allocation'] = [row.copy() for row in solution]
            current_step['quantity'] = quantity
            self.animation_steps.append(current_step)
            
            if current_supply[i] == 0:
                i += 1
            else:
                j += 1
        
        self.solution = solution
        return solution
    
    def calculate_total_cost(self):
        if self.solution is None:
            return 0
        total_cost = 0
        for i in range(self.n):
            for j in range(self.m):
                total_cost += self.solution[i][j] * self.costs[i][j]
        return total_cost

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/solve', methods=['POST'])
def solve():
    try:
        data = request.json
        
        # Получаем данные из запроса
        supply = list(map(int, data['supply']))
        demand = list(map(int, data['demand']))
        costs = [list(map(int, row)) for row in data['costs']]
        
        # Создаем и решаем задачу
        problem = TransportProblem(supply, demand, costs)
        
        # Сохраняем оригинальные данные
        original_data = {
            'supply': problem.original_supply,
            'demand': problem.original_demand,
            'costs': problem.original_costs,
            'n': len(supply),
            'm': len(demand)
        }
        
        # Проверяем баланс и балансируем при необходимости
        was_balanced = problem.balance_problem()
        
        # Решаем методом северо-западного угла
        solution = problem.northwest_corner_method()
        total_cost = problem.calculate_total_cost()
        
        # Формируем ответ (убеждаемся, что все данные сериализуемы)
        response = {
            'success': True,
            'original_data': original_data,
            'was_balanced': was_balanced,
            'fictitious_added': problem.fictitious_added,
            'balanced_supply': problem.supply,
            'balanced_demand': problem.demand,
            'balanced_costs': problem.costs,
            'solution': problem.solution,  # Уже список, не numpy array
            'total_cost': total_cost,
            'animation_steps': problem.animation_steps,
            'n': problem.n,
            'm': problem.m
        }
        
        return jsonify(response)
        
    except Exception as e:
        import traceback
        print("Error:", str(e))
        print("Traceback:", traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

if __name__ == '__main__':
    app.run(debug=True)