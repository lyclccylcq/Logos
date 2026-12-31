plugins { application }

dependencies {
    implementation(project(":catalog"))
}

application {
    mainClass.set("notes.Screen")
}
