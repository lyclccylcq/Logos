def user():
    print("dependency")
    return "Lin"

def endpoint(name):
    return "hello " + name

print("before")
print(endpoint(user()))
print("after")
