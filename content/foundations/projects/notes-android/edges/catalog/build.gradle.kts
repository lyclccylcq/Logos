plugins { `java-library` }

dependencies {
    if (providers.gradleProperty("hideKey").isPresent) {
        implementation(project(":key"))
    } else {
        api(project(":key"))
    }
}
