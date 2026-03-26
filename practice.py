from dataclasses import dataclass
from typing import Optional


@dataclass
class Task:
    """
    A task is defined by a unique id, duration, and a list of dependencies that must be completed before it
    """
    id: str
    duration: float
    dependencies: list["Task"]

    def __repr__(self) -> str:
        return f"Task({self.id})"


# --- Example Workflow ---
#
#       Task A
#      /      \
#   Task B    Task C
#      \      /
#       Task D
#         |
#       Task E
#
from collections import deque

def waiting_time(all_tasks: list[Task], task_id: str) -> float:
    """
    Part 1
    Measure how long a task T needs to wait before it can start running.
    You may assume all tasks can be ran in parallel, wherever possible.

    --- Example ---

            Task A (1.0s)
          /               \
      Task B (2.0s)   Task C (3.0s)
         \                /
            Task D (1.5s)
                 |
            Task E (0.5s)

    waiting_time(all_tasks, "A") -> 0s
    waiting_time(all_tasks, "B") -> 1.0s
    waiting_time(all_tasks, "E") -> 5.5s
    """
    # IMPLEMENT THIS
    """
    compute all possible paths, take max as the waiting time

    """

    task_index = None
    for i in range(0, len(all_tasks)):
        task = all_tasks[i]
        if task.id == task_id: 
            task_index = i
            break
    
    if task_index is None:
        print('something is wrong')
        return 0.0

    start_task = all_tasks[task_index]

    
    dependencies = start_task.dependencies # list of dependencies

    current_path = [start_task.id]
    current_time = start_task.duration
    queue = deque([(current_path, 0.0, start_task)])

    #(current_path, current_time, new_task)
    current_task = start_task

    results = []


    while queue:

        current_path, current_time, current_task = queue.popleft()
        dependencies = current_task.dependencies 
        #b, c
        for dep_task in dependencies: 
            current_path.append(dep_task.id)
            current_time += dep_task.duration

            if len(dep_task.dependencies) != 0:
                # for new_dep in dep_task.dependencies: 
                #     # new_path = current_path.copy().append(new_dep.id)
                queue.append((current_path.copy(), current_time, dep_task)) # d b, time, a
            else:
                results.append(current_time)
            current_time -= dep_task.duration
            current_path.pop()


    if len(results) == 0:
        return 0.0
    return max(results) 


def find_bottlenecks(all_tasks: list[Task]) -> list[str]:
    """
    Part 2
    Tasks can be removed from a workflow. On removal, all dependencies will be inherited.
    Find the task that reduces the total execution time the most after removal.
    If there are multiple tasks, return any one of them. If no possible task, then return an empty list.

    --- Example ---

             Task A (1s)
          /               \
      Task B (2.0s)   Task C (3.0s)
         \                /
            Task D (1.5s)
                  |
             Task E (0.5s)

       After removing Task D
             Task A (1s)
          /               \
      Task B (2.0s)   Task C (3.0s)
         \                /
            Task E (0.5s)

    find_bottlenecks(all_tasks) -> ["D"]

    EdCa, edba, dca, dba, etc.

    """
    # IMPLEMENT THIS
    return []


if __name__ == "__main__":
    # Create the example workflow
    task_a = Task(id="A", duration=1.0, dependencies=[])
    task_b = Task(id="B", duration=2.0, dependencies=[task_a])
    task_c = Task(id="C", duration=3.0, dependencies=[task_a])
    task_d = Task(id="D", duration=1.5, dependencies=[task_b, task_c])
    task_e = Task(id="E", duration=0.5, dependencies=[task_d])

    all_tasks = [task_a, task_b, task_c, task_d, task_e]

    # Test Part 1: waiting_time
    print("=== Part 1: Waiting Time ===")
    print(f'waiting_time(all_tasks, "A") -> {waiting_time(all_tasks, "A")}s (expected: 0s)')
    print(f'waiting_time(all_tasks, "B") -> {waiting_time(all_tasks, "B")}s (expected: 1.0s)')
    print(f'waiting_time(all_tasks, "C") -> {waiting_time(all_tasks, "C")}s (expected: 1.0s)')
    print(f'waiting_time(all_tasks, "D") -> {waiting_time(all_tasks, "D")}s (expected: 4.0s)')
    print(f'waiting_time(all_tasks, "E") -> {waiting_time(all_tasks, "E")}s (expected: 5.5s)')

    # # Test Part 2: find_bottlenecks
    # print("\n=== Part 2: Find Bottlenecks ===")
    # bottlenecks = find_bottlenecks(all_tasks)
    # print(f'find_bottlenecks(all_tasks) -> {bottlenecks} (expected: ["D"])')